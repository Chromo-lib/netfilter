import { declarativeNetRequest } from "../constants";
import RulesManager from "../helpers/RulesManager";

type RuleType = 'dynamic' | 'session';
type RuleRequest = {
  message?: string;
  ruleType?: string;
  url?: string;
  rules?: chrome.declarativeNetRequest.Rule[];
  methodName?: string;
  ruleActionType?: string;
};

function isRuleType(value: string | undefined): value is RuleType {
  return value === 'dynamic' || value === 'session';
}

export default async function handleRules(request: RuleRequest) {
  const { message, ruleType, url, rules, methodName, ruleActionType } = request;

  if (message === 'add:rules') {
    if (!isRuleType(ruleType) || !Array.isArray(rules) || rules.length === 0) {
      throw new Error('Choose a rule type and provide at least one valid rule.');
    }

    await RulesManager.add({ rules, ruleType });
    return { message: `${rules.length} rule${rules.length === 1 ? '' : 's'} added successfully.` };
  }

  if (message === 'remove:rules') {
    if (!isRuleType(ruleType) || !Array.isArray(rules) || rules.length === 0) {
      throw new Error('Choose a rule type and provide at least one rule to remove.');
    }

    await RulesManager.remove({ rules, ruleType });
    return { message: `${rules.length} rule${rules.length === 1 ? '' : 's'} removed successfully.` };
  }

  if (message === 'block:url') {
    if (typeof url !== 'string') throw new Error('Enter a domain or URL.');
    const rule = await RulesManager.generate(url, ruleActionType || '');
    if (!rule) return { message: 'A matching built-in, dynamic, or session rule already exists.' };

    await RulesManager.add({ rules: [rule], ruleType: 'dynamic' });
    return { message: `${url}: ${ruleActionType === 'ALLOW' ? 'allow' : 'block'} rule added.` };
  }

  if (message === 'get:rules') {
    if (methodName === 'getMatchedRules') {
      const { rulesMatchedInfo } = await declarativeNetRequest.getMatchedRules();
      return { rules: rulesMatchedInfo };
    }

    if (methodName === 'getDynamicRules'
      || methodName === 'getSessionRules'
      || methodName === 'getEnabledRulesets') {
      return { rules: await RulesManager.findMany(methodName) };
    }

    throw new Error('Select a supported rule list.');
  }

  return { message: 'Unsupported background request.' };
}
