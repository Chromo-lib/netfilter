let counter = 0;
const ERROR_LOGS_KEY = 'requestErrorLogs';
const ERROR_COUNT_KEY = 'requestErrorCount';
const MAX_SAVED_ERRORS = 500;

export { ERROR_COUNT_KEY, ERROR_LOGS_KEY };

export function resetErrorCount() {
  counter = 0;
  chrome.action.setBadgeText({ text: '' });
}

export default async function onErrorOccurred(details: chrome.webRequest.OnErrorOccurredDetails) {
  if (!details.error) return;

  try {
    const saved = await chrome.storage.session.get([ERROR_LOGS_KEY, ERROR_COUNT_KEY]);
    const logs = Array.isArray(saved[ERROR_LOGS_KEY])
      ? saved[ERROR_LOGS_KEY] as chrome.webRequest.OnErrorOccurredDetails[]
      : [];
    const savedCount = Number(saved[ERROR_COUNT_KEY]);
    counter = Math.min((Number.isFinite(savedCount) ? savedCount : counter) + 1, 9999);
    await chrome.storage.session.set({
      [ERROR_LOGS_KEY]: [...logs, details].slice(-MAX_SAVED_ERRORS),
      [ERROR_COUNT_KEY]: counter
    });
  } catch (error) {
    counter = Math.min(counter + 1, 9999);
    console.error('Unable to persist the network error log.', error);
  }

  chrome.action.setBadgeBackgroundColor({ color: '#c33747' });
  chrome.action.setBadgeText({ text: counter > 999 ? '999+' : String(counter) });
  void chrome.runtime.sendMessage({ details }).catch(error => {
    const message = error instanceof Error ? error.message : String(error);
    if (!message.toLowerCase().includes('receiving end does not exist')) {
      console.error('Unable to notify the editor about a network error.', error);
    }
  });
}
