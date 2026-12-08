import { preRules } from "../constants";
import showMessage from "../utils/showMessage";

export default function onAddRules(e: any) {
  e.preventDefault();
  try {
    const ruleType = e.target.elements[0].value;
    const action = e.target.elements[1].value;
    if (window.confirm(`Do you really want to ${action} these rules? `)) {
      chrome.runtime.sendMessage({
        message: action + ':rules',
        ruleType,
        rules: JSON.parse(preRules.innerText)
      }, response => {
        if (chrome.runtime.lastError) {
          showMessage(chrome.runtime.lastError.message || 'The background worker did not respond.', 'error');
          return;
        }
        if (response?.error) {
          showMessage(response.error, 'error');
        } else {
          showMessage(response?.message || 'Rule request completed.', 'success');
        }
      });
    }
  } catch (error) {
    showMessage(error instanceof Error ? error.message : String(error), 'error');
  }
}