import Split from 'split.js'
import { formAddRules, formBlockAllowDomain, formGetRules, formSearch, formSettings, modalSettings, preRules, snackbar, webResponseAction } from "./constants";
import onAddRules from './events/onAddRules';
import onBlockURL from './events/onBlockURL';
import onGetRules from './events/onGetRules';
import onMessages from "./events/onMessages";
import onSearch from "./events/onSearch";
import onSnackbar from './events/onSnackbar';
import onWebResponseAction from './events/onWebResponseAction';
import onSettings from './events/onSettings';
import settings from './utils/settings';
import { readSettings } from './utils/settings';
import webResponseList from './dom/webResponseList';
import showMessage from './utils/showMessage';

preRules.innerHTML = JSON.stringify([
  {
    "id": 5000,
    "priority": 2,
    "action": {
      "type": "block"
    },
    "condition": {
      "requestDomains": ["ghost.io", "chatlio.com", "vimkit.io", "peer5.com"],
      "domainType": "thirdParty",
      "resourceTypes": ["script", "image", "object", "xmlhttprequest", "media", "websocket", "webtransport"]
    }
  }
], null, 2);

window.addEventListener('DOMContentLoaded', () => {
  Split(['main', 'aside'], { sizes: [75, 25] });

  settings().load();
  const permissions = chrome.runtime.getManifest().permissions ?? [];
  if (!permissions.includes('declarativeNetRequestFeedback')
    || typeof chrome.declarativeNetRequest.getMatchedRules !== 'function') {
    document.querySelector('#methodName option[value="getMatchedRules"]')?.remove();
  }

  chrome.runtime.onMessage.addListener(onMessages);

  formGetRules.addEventListener('submit', onGetRules);
  formAddRules.addEventListener('submit', onAddRules);
  formBlockAllowDomain.addEventListener('submit', onBlockURL);

  formSearch.addEventListener('submit', onSearch);
  formSearch.addEventListener('input', onSearch);
  formSearch.addEventListener('change', onSearch);
  formSettings.addEventListener('submit', onSettings)

  webResponseAction.addEventListener('click', onWebResponseAction);
  const errorFilter = document.getElementById('errname') as HTMLSelectElement;
  const errorTab = document.getElementById('tab-errors')!;
  const successTab = document.getElementById('tab-success')!;
  const errorList = document.getElementById('list-webResponse')!;
  const successList = document.getElementById('list-webResponse-success')!;
  const filteredList = document.getElementById('list-webResponse-filter')!;
  document.querySelector('.list-webResponse')!.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return;
    const blockButton = event.target.closest<HTMLButtonElement>('[data-log-action="block"]');
    if (!blockButton) return;

    const urlInput = document.getElementById('rule-url') as HTMLInputElement;
    const actionSelect = document.getElementById('ruleActionType') as HTMLSelectElement;
    urlInput.value = blockButton.dataset.url ?? '';
    actionSelect.value = 'BLOCK';
    urlInput.focus();
    showMessage('URL loaded into the Block/Allow form. Submit to apply the rule.', 'info');
  });
  [errorTab, successTab].forEach(tab => tab.addEventListener('click', () => {
    const showErrors = tab === errorTab;
    errorTab.setAttribute('aria-selected', String(showErrors));
    successTab.setAttribute('aria-selected', String(!showErrors));
    errorTab.classList.toggle('is-active', showErrors);
    successTab.classList.toggle('is-active', !showErrors);
    errorList.classList.toggle('d-none', !showErrors);
    successList.classList.toggle('d-none', showErrors);
    errorFilter.disabled = !showErrors;
    if (readSettings().autoClearFilters) {
      formSearch.reset();
      filteredList.replaceChildren();
      filteredList.classList.add('d-none');
    } else {
      formSearch.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }));
  errorFilter.disabled = false;
  document.getElementById('close-settings')!.addEventListener('click', onWebResponseAction);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') modalSettings.classList.add('d-none');
  });
  snackbar.querySelector('button')!.addEventListener('click', onSnackbar);

  chrome.runtime.sendMessage({ message: 'get:webResponseErrorDetails' }, response => {
    if (chrome.runtime.lastError) {
      showMessage(chrome.runtime.lastError.message || 'Unable to load previous request errors.', 'error');
      return;
    }
    if (response?.error) {
      showMessage(response.error, 'error');
      return;
    }
    response?.details?.forEach((details: chrome.webRequest.OnErrorOccurredDetails) => webResponseList(details));
    response?.completedDetails?.forEach((details: chrome.webRequest.OnCompletedDetails) =>
      webResponseList(details, successList)
    );
  });
});