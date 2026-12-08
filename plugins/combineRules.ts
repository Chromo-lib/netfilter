import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "fs";
import { resolve } from "path";
import updateRule from './updateRule';

function removeDuplicates(arr) {
  return arr.filter((item, index) => {
    item = item.replace(/(\?|\/)$/g, '');
    return arr.indexOf(item) === index
  });
}

const DATA_FILTERS_PATH = resolve(process.cwd(), '_filters');
const RULESETS_PATH = resolve(process.cwd(), 'rulesets');
const rules = [];

function staticRulesIndex(allRules) {
  const urlFilters = new Map();
  const requestDomains = new Map();
  const maxPriority = Math.max(1, ...allRules.map(rule => rule.priority ?? 1));
  const maxPriorityActions = [...new Set(allRules
    .filter(rule => (rule.priority ?? 1) === maxPriority)
    .map(rule => rule.action.type))];

  allRules.forEach(rule => {
    if (!['block', 'allow'].includes(rule.action.type)) return;

    const condition = rule.condition;
    const conditionKeys = Object.keys(condition);
    const isSimpleUrlFilter = typeof condition.urlFilter === 'string'
      && condition.isUrlFilterCaseSensitive !== true
      && conditionKeys.every(key => ['urlFilter', 'isUrlFilterCaseSensitive'].includes(key));

    if (isSimpleUrlFilter) {
      const filter = condition.urlFilter.toLowerCase();
      urlFilters.set(`${rule.action.type}:${filter}`, {
        action: rule.action.type,
        filter,
        priority: rule.priority ?? 1
      });
    }

    if (conditionKeys.length === 1 && conditionKeys[0] === 'requestDomains') {
      (condition.requestDomains || []).forEach(domain => {
        const normalizedDomain = domain.toLowerCase();
        requestDomains.set(`${rule.action.type}:${normalizedDomain}`, {
          action: rule.action.type,
          domain: normalizedDomain,
          priority: rule.priority ?? 1
        });
      });
    }
  });

  return {
    maxPriority,
    maxPriorityActions,
    urlFilters: [...urlFilters.values()],
    requestDomains: [...requestDomains.values()]
  };
}

const onReadDir = directoryName => {

  const dirFiles = readdirSync(resolve(DATA_FILTERS_PATH, directoryName))
    .filter(file => file !== 'rule.json' && file !== 'exclude.txt');

  //@ts-nocheck
  const rule = require(resolve(DATA_FILTERS_PATH, directoryName, 'rule.json'));

  dirFiles.forEach(fileName => {
    const fileLines = readFileSync(resolve(DATA_FILTERS_PATH, directoryName, fileName), 'utf8').split(/\n/g);
    const domainList = removeDuplicates(fileLines);

    if (/regexFilter/gi.test(directoryName)) {

      const excludedRequestDomains = readFileSync(resolve(DATA_FILTERS_PATH, directoryName, 'exclude.txt'), 'utf8')
        .split(/\n/g)
        .filter(line => line && line.trim());

      const sliceNum = 3;
      let sliceEnd = sliceNum;

      for (let i = 0; i < domainList.length - 1; i += sliceNum) {
        rules.push({
          ...rule,
          condition: {
            ...rule.condition,
            regexFilter: domainList.slice(i, sliceEnd).join('|'),
            excludedRequestDomains,
            excludedInitiatorDomains: excludedRequestDomains
          }
        });

        sliceEnd += sliceNum;
      }
    }
    if (directoryName.includes('urlFilter')) {
      for (let i = 0; i < domainList.length - 1; i++) {
        rules.push({ ...rule, condition: { ...rule.condition, urlFilter: "||" + domainList[i] + "^", } });
      }
    }
    if (!/regexFilter|urlFilter/gi.test(directoryName)) {
      const domain = rule.condition.requestDomains ? 'requestDomains' : 'initiatorDomains';
      const ruleDefinition = { ...rule, condition: { ...rule.condition, [domain]: domainList } };
      rules.push(ruleDefinition);
    }
  })
}

export function combineRules() {
  return {
    name: 'combine-rules',
    async buildEnd() {

      updateRule()

      readdirSync(DATA_FILTERS_PATH).forEach(onReadDir);

      console.log('\nNumber of rules = ', rules.length);

      mkdirSync(resolve(process.cwd(), 'dist'), { recursive: true });
      const staticRules = [...rules];
      readdirSync(RULESETS_PATH)
        .filter(file => file.endsWith('.json'))
        .forEach(file => {
          const parsed = JSON.parse(readFileSync(resolve(RULESETS_PATH, file), 'utf8'));
          staticRules.push(...parsed);
        });

      writeFileSync(
        resolve(process.cwd(), 'dist', 'ruleset_1.json'),
        JSON.stringify(rules.map((rule, i) => (rule.id = i + 1, rule)))
      );
      writeFileSync(
        resolve(process.cwd(), 'dist', 'static-rules-index.json'),
        JSON.stringify(staticRulesIndex(staticRules))
      );

    }
  };
}
