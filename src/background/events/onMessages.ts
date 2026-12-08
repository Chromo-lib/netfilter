import handleRules from "../messaging/handleRules";
import { ERROR_COUNT_KEY, ERROR_LOGS_KEY, resetErrorCount } from "./onErrorOccurred";
import { COMPLETED_LOGS_KEY } from "./onRequestCompleted";

function messageOf(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

export default function onMessages(request: any, _: chrome.runtime.MessageSender, sendResponse: (response?: any) => void) {
  if (request.message === 'get:webResponseErrorDetails') {
    chrome.storage.session.get([ERROR_LOGS_KEY, COMPLETED_LOGS_KEY]).then(result => {
      const details = result[ERROR_LOGS_KEY];
      const completedDetails = result[COMPLETED_LOGS_KEY];
      sendResponse({
        details: Array.isArray(details) ? details : [],
        completedDetails: Array.isArray(completedDetails) ? completedDetails : []
      });
    }).catch(error => {
      console.error('Unable to load the network error history.', error);
      sendResponse({ error: messageOf(error) });
    });
    return true;
  }

  if (request.message === 'clear:errorCount') {
    resetErrorCount();
    chrome.storage.session.remove([ERROR_LOGS_KEY, COMPLETED_LOGS_KEY, ERROR_COUNT_KEY]).then(() => {
      sendResponse({ message: 'Logs cleared.' });
    }).catch(error => {
      console.error('Unable to clear the network error history.', error);
      sendResponse({ error: messageOf(error) });
    });
    return true;
  }

  void handleRules(request).then(sendResponse).catch(error => {
    const message = messageOf(error);
    console.error('Background request failed.', error);
    sendResponse({ error: message });
  });
  return true;
}
