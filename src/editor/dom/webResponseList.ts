import { listWebResponseEL, logInfoEl } from "../constants";
import { readSettings } from "../utils/settings";

type WebResponseDetails = chrome.webRequest.OnErrorOccurredDetails | chrome.webRequest.OnCompletedDetails;

function statusClass(error: string) {
  const normalized = error.toLowerCase();
  if (normalized.includes('blocked')) return 'status-blocked';
  if (normalized.includes('aborted') || normalized.includes('cancelled')) return 'status-aborted';
  if (/connection|network|internet|timed_out|dns|unreachable/.test(normalized)) return 'status-network';
  return 'status-error';
}

function addMetadata(parent: HTMLElement, value: string) {
  const element = document.createElement('small');
  element.textContent = value;
  parent.append(element);
}

export default function webResponseList(
  details: WebResponseDetails,
  container: ParentNode = listWebResponseEL
) {
  if (!details?.url) return;
  const parentEL = container instanceof HTMLElement ? container : listWebResponseEL;
  if (parentEL.id !== 'list-webResponse-filter' && details.requestId) {
    const alreadyRendered = [...parentEL.querySelectorAll<HTMLElement>('[data-request-id]')]
      .some(row => row.dataset.requestId === details.requestId);
    if (alreadyRendered) return;
  }

  const error = 'error' in details && details.error ? details.error : '';
  const statusText = error || ('statusCode' in details ? `${details.statusCode} ${details.statusLine}` : 'Unknown error');
  const time = new Date(details.timeStamp);
  parentEL.querySelector('.empty-state')?.remove();
  const row = document.createElement('li');
  row.className = 'request-entry border-top fadein';
  if (details.requestId) row.dataset.requestId = details.requestId;

  const serializedDetails = document.createElement('textarea');
  serializedDetails.name = 'details';
  serializedDetails.hidden = true;
  serializedDetails.value = JSON.stringify(details);
  row.append(serializedDetails);

  const heading = document.createElement('div');
  heading.className = 'request-heading';

  const type = document.createElement('span');
  type.className = 'tag';
  if (details.type) type.classList.add(details.type.toLowerCase());
  type.textContent = details.type || 'other';

  const url = document.createElement('span');
  url.className = 'request-url truncate';
  url.textContent = details.url;
  url.title = details.url;

  heading.append(type, url);

  const metadata = document.createElement('div');
  metadata.className = 'request-meta';

  const metadataGroup = document.createElement('div');
  metadataGroup.className = 'request-meta-group';
  const preference = readSettings();
  if (details.initiator && preference.showInitiator) {
    const initiator = document.createElement('small');
    initiator.className = 'metadata-initiator';
    initiator.textContent = details.initiator;
    metadataGroup.append(initiator);
  }
  if (details.method && preference.showRequestMethod) {
    const method = document.createElement('small');
    method.className = 'metadata-method';
    method.textContent = details.method;
    metadataGroup.append(method);
  }
  if (details.ip && preference.showIp) {
    const ip = document.createElement('small');
    ip.className = 'metadata-ip';
    ip.textContent = details.ip;
    metadataGroup.append(ip);
  }
  if (preference.showTimestamp) {
    const timestamp = document.createElement('small');
    timestamp.className = 'metadata-timestamp';
    timestamp.textContent = Number.isNaN(time.getTime()) ? 'Unknown time' : time.toLocaleString();
    metadataGroup.append(timestamp);
  }

  const status = document.createElement('span');
  status.className = `status-badge request-error ${error ? statusClass(error) : 'status-success'}`;
  status.textContent = statusText;
  status.title = statusText;

  metadata.append(metadataGroup, status);
  if (!('error' in details)) {
    const blockButton = document.createElement('button');
    blockButton.type = 'button';
    blockButton.className = 'request-block-action';
    blockButton.dataset.logAction = 'block';
    blockButton.dataset.url = details.url;
    blockButton.textContent = 'Block URL';
    blockButton.title = 'Load this URL into the Block/Allow form';
    metadata.append(blockButton);
  }

  row.append(heading, metadata);
  parentEL.append(row);

  if (parentEL === listWebResponseEL || parentEL.id === 'list-webResponse-success') {
    const limit = readSettings().preserveLogLimit;
    const entries = [...parentEL.querySelectorAll('.request-entry')];
    while (entries.length > limit) {
      entries.shift()?.remove();
    }
  }

  if (parentEL === listWebResponseEL) {
    const count = listWebResponseEL.querySelectorAll('.request-entry').length;
    const summary = document.createElement('span');
    summary.className = 'log-summary';
    addMetadata(summary, `${count} ${count === 1 ? 'error' : 'errors'} captured`);
    addMetadata(summary, `Updated ${new Date().toLocaleTimeString()}`);

    const version = document.createElement('small');
    version.textContent = `NetFilter ${chrome.runtime.getManifest().version}`;

    logInfoEl.replaceChildren(summary, version);
  } else if (parentEL.id === 'list-webResponse-success') {
    const count = parentEL.querySelectorAll('.request-entry').length;
    const summary = document.createElement('span');
    summary.className = 'log-summary';
    addMetadata(summary, `${count} ${count === 1 ? 'completed request' : 'completed requests'} captured`);
    addMetadata(summary, `Updated ${new Date().toLocaleTimeString()}`);

    const version = document.createElement('small');
    version.textContent = `NetFilter ${chrome.runtime.getManifest().version}`;

    logInfoEl.replaceChildren(summary, version);
  }
}
