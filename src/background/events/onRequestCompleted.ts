const COMPLETED_LOGS_KEY = 'requestCompletedLogs';
const MAX_SAVED_LOGS = 500;
let completedLogsWrite: Promise<void> = Promise.resolve();

export { COMPLETED_LOGS_KEY };

async function persistCompletedLog(details: chrome.webRequest.OnCompletedDetails) {
  const saved = await chrome.storage.session.get(COMPLETED_LOGS_KEY);
  const logs = Array.isArray(saved[COMPLETED_LOGS_KEY])
    ? saved[COMPLETED_LOGS_KEY] as chrome.webRequest.OnCompletedDetails[]
    : [];
  await chrome.storage.session.set({
    [COMPLETED_LOGS_KEY]: [...logs, details].slice(-MAX_SAVED_LOGS)
  });
}

export default async function onRequestCompleted(details: chrome.webRequest.OnCompletedDetails) {
  completedLogsWrite = completedLogsWrite
    .then(() => persistCompletedLog(details))
    .catch(error => console.error('Unable to persist the completed request log.', error));
  await completedLogsWrite;
  void chrome.runtime.sendMessage({ message: 'request:completed', details }).catch(error => {
    const message = error instanceof Error ? error.message : String(error);
    if (!message.toLowerCase().includes('receiving end does not exist')) {
      console.error('Unable to notify the editor about a completed request.', error);
    }
  });
}
