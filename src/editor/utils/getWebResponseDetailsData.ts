import { listWebResponseEL } from "../constants";

export default function getWebResponseDetailsData(container: HTMLElement = listWebResponseEL) {
  return [...container.querySelectorAll('textarea')]
    .map(v => JSON.parse(v.value) as chrome.webRequest.OnErrorOccurredDetails | chrome.webRequest.OnCompletedDetails);
}