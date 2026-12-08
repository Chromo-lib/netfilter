import { declarativeNetRequest, RuleActionType } from "../constants";

type RuleType = 'dynamic' | 'session';
type RuleQuery = 'getDynamicRules' | 'getSessionRules' | 'getEnabledRulesets';
type StaticRulesIndex = {
  maxPriority: number;
  maxPriorityActions: string[];
  urlFilters: { action: string; filter: string; priority: number }[];
  requestDomains: { action: string; domain: string; priority: number }[];
};

function hostnameMatches(hostname: string, domain: string) {
  const normalizedHostname = hostname.toLowerCase();
  return normalizedHostname === domain || normalizedHostname.endsWith(`.${domain}`);
}

export default class RulesManager {
  private static staticRulesIndexPromise: Promise<StaticRulesIndex> | null = null;

  private static async getStaticRulesIndex(): Promise<StaticRulesIndex> {
    if (!this.staticRulesIndexPromise) {
      this.staticRulesIndexPromise = fetch(chrome.runtime.getURL('static-rules-index.json'))
        .then(async response => {
          if (!response.ok) throw new Error('Unable to load the built-in rule index.');
          const index = await response.json() as StaticRulesIndex;
          if (!Number.isInteger(index.maxPriority)
            || !Array.isArray(index.maxPriorityActions)
            || !Array.isArray(index.urlFilters)
            || !Array.isArray(index.requestDomains)) {
            throw new Error('The built-in rule index is invalid.');
          }
          return index;
        })
        .catch(error => {
          this.staticRulesIndexPromise = null;
          throw error;
        });
    }

    return this.staticRulesIndexPromise;
  }

  private static async allocateIds(ruleType: RuleType, count: number): Promise<number[]> {
    const rules = ruleType === 'dynamic'
      ? await declarativeNetRequest.getDynamicRules()
      : await declarativeNetRequest.getSessionRules();
    const occupiedIds = new Set(rules.map(rule => rule.id));
    const highestId = ruleType === 'dynamic'
      ? declarativeNetRequest.MAX_NUMBER_OF_DYNAMIC_RULES
      : declarativeNetRequest.MAX_NUMBER_OF_SESSION_RULES;
    const availableIds: number[] = [];

    for (let id = highestId; id > 0; id--) {
      if (!occupiedIds.has(id)) availableIds.push(id);
      if (availableIds.length === count) return availableIds;
    }

    throw new Error(`Only ${availableIds.length} ${ruleType} rule IDs are available.`);
  }

  static async add({ rules, ruleType }: { rules: chrome.declarativeNetRequest.Rule[]; ruleType: RuleType }) {
    const ids = await this.allocateIds(ruleType, rules.length);
    const addRules = rules.map((rule, index) => ({ ...rule, id: ids[index] }));

    if (ruleType === 'dynamic') {
      await declarativeNetRequest.updateDynamicRules({ addRules });
    } else {
      await declarativeNetRequest.updateSessionRules({ addRules });
    }
  }

  static async generate(url: string, ruleActionType: string): Promise<chrome.declarativeNetRequest.Rule | null> {
    const input = url.trim();
    if (!input) throw new Error('Enter a domain or URL.');

    const parsedUrl = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(input) ? input : `https://${input}`);
    const actionType = ruleActionType === 'ALLOW' ? RuleActionType.ALLOW : RuleActionType.BLOCK;
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      throw new Error('Only HTTP and HTTPS URLs can be blocked or allowed.');
    }
    if (!['BLOCK', 'ALLOW'].includes(ruleActionType)) {
      throw new Error('Choose either BLOCK or ALLOW.');
    }

    const path = parsedUrl.pathname === '/' ? '' : parsedUrl.pathname;
    const urlFilter = `||${parsedUrl.host}${path}${parsedUrl.search}^`;
    const urlFilterLower = urlFilter.toLowerCase();
    const baseDomainFilter = `||${parsedUrl.host.toLowerCase()}^`;
    const hostname = parsedUrl.hostname.toLowerCase();
    const staticRules = await this.getStaticRulesIndex();
    const matchingStaticRules = [
      ...staticRules.urlFilters.filter(rule => rule.filter === urlFilterLower || rule.filter === baseDomainFilter),
      ...staticRules.requestDomains
        .filter(rule => hostnameMatches(parsedUrl.hostname, rule.domain))
    ];
    const dynamicRules = await declarativeNetRequest.getDynamicRules();
    const sessionRules = await declarativeNetRequest.getSessionRules();
    const allRules = [...dynamicRules, ...sessionRules];
    const matchingRules = allRules.filter(({ condition }) => {
      const filter = condition.urlFilter?.toLowerCase();
      const conditionKeys = Object.keys(condition);
      const simpleFilter = conditionKeys.every(key => ['urlFilter', 'isUrlFilterCaseSensitive'].includes(key));
      const simpleDomains = conditionKeys.length === 1 && conditionKeys[0] === 'requestDomains';

      if (simpleFilter && (filter === urlFilter.toLowerCase()
        || filter === `||${parsedUrl.host.toLowerCase()}^`)) return true;

      return simpleDomains && (condition.requestDomains ?? []).some(domain => {
        const normalizedDomain = domain.toLowerCase();
        return hostname === normalizedDomain || hostname.endsWith(`.${normalizedDomain}`);
      });
    });

    const knownMatchingRules = [
      ...matchingRules.map(rule => ({
        action: rule.action.type,
        priority: rule.priority ?? 1,
        isStatic: false
      })),
      ...matchingStaticRules.map(rule => ({ ...rule, isStatic: true }))
    ];
    const highestMatchingPriority = Math.max(0, ...knownMatchingRules.map(rule => rule.priority));
    const highestPriorityRules = knownMatchingRules.filter(rule => rule.priority === highestMatchingPriority);
    const highestAction = highestPriorityRules.some(rule => rule.action === RuleActionType.ALLOW)
      ? RuleActionType.ALLOW
      : highestPriorityRules[0]?.action;
    const alreadyEffective = highestAction === actionType
      && ((highestPriorityRules.some(rule => rule.isStatic && rule.action === actionType)
          && staticRules.maxPriorityActions.every(action => action === actionType))
        || highestMatchingPriority > staticRules.maxPriority);
    if (alreadyEffective) return null;

    const [id] = await this.allocateIds('dynamic', 1);
    return {
      id,
      priority: Math.max(staticRules.maxPriority, highestMatchingPriority) + 1,
      action: { type: actionType },
      condition: { urlFilter, isUrlFilterCaseSensitive: false }
    };
  }

  static async remove({ rules, ruleType }: { rules: chrome.declarativeNetRequest.Rule[]; ruleType: RuleType }) {
    const removeRuleIds = rules.map(rule => rule.id);
    if (ruleType === 'dynamic') {
      await declarativeNetRequest.updateDynamicRules({ removeRuleIds });
    } else {
      await declarativeNetRequest.updateSessionRules({ removeRuleIds });
    }
  }

  static async findMany(methodName: RuleQuery): Promise<chrome.declarativeNetRequest.Rule[] | string[]> {
    switch (methodName) {
      case 'getDynamicRules':
        return declarativeNetRequest.getDynamicRules();
      case 'getSessionRules':
        return declarativeNetRequest.getSessionRules();
      case 'getEnabledRulesets':
        return declarativeNetRequest.getEnabledRulesets();
    }
  }
}
