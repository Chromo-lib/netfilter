import showMessage from "../utils/showMessage";

export default function onGetRules(e: any) {
  e.preventDefault();
  const methodName = e.target.elements[0].value;
  chrome.runtime.sendMessage({ message: 'get:rules', methodName }, response => {
    if (chrome.runtime.lastError) {
      showMessage(chrome.runtime.lastError.message || 'The background worker did not respond.', 'error');
      return;
    }
    if (response?.error) {
      showMessage(response.error, 'error');
      return;
    }
    showMessage(JSON.stringify(response?.rules ?? [], null, 2), 'info');
  });
}