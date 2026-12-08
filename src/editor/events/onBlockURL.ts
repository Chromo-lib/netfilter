import showMessage from "../utils/showMessage";

export default function onBlockURL(e: any) {
  e.preventDefault();
  try {
    const url = e.target.elements[0].value.trim();
    const ruleActionType = e.target.elements[1].value;

    const action = ruleActionType === 'BLOCK' ? 'Block' : 'Allow';
    if (window.confirm(`${action} requests matching this URL?\n\n${url}\n\nThis rule will take effect immediately.`)) {
      chrome.runtime.sendMessage({ message: 'block:url', url, ruleActionType }, response => {
        if (chrome.runtime.lastError) {
          showMessage(chrome.runtime.lastError.message || 'The background worker did not respond.', 'error');
          return;
        }
        if (response?.error) {
          showMessage(response.error, 'error');
        } else {
          showMessage(response?.message || 'Rule request completed.', 'success');
        }
        if (!response?.error) e.target.reset();
      });
    }
  } catch (error) {
    showMessage(error instanceof Error ? error.message : String(error), 'error');
  }
}