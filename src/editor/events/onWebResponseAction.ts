import { listWebResponseEL, modalSettings, logInfoEl, formSearch } from "../constants";
import getWebResponseDetailsData from "../utils/getWebResponseDetailsData";
import copy from '../utils/copy'
import download from '../utils/download'
import showMessage from '../utils/showMessage'

export default function onWebResponseAction(e: Event) {
  const target = e.target;
  if (!(target instanceof Element)) return;

  switch (target.closest<HTMLElement>('[data-id]')?.dataset.id) {
    case 'clear':
      listWebResponseEL.replaceChildren();
      document.getElementById('list-webResponse-success')!.replaceChildren();
      document.getElementById('list-webResponse-filter')!.replaceChildren();
      document.getElementById('list-webResponse-filter')!.classList.add('d-none');
      const errorEmptyState = document.createElement('li');
      errorEmptyState.className = 'empty-state';
      errorEmptyState.textContent = 'Logs cleared. New request errors will appear here.';
      listWebResponseEL.append(errorEmptyState);
      const successEmptyState = document.createElement('li');
      successEmptyState.className = 'empty-state';
      successEmptyState.textContent = 'Completed requests will appear here while this editor is open.';
      document.getElementById('list-webResponse-success')!.append(successEmptyState);
      formSearch.reset();
      logInfoEl.textContent = `Logs cleared at ${new Date().toLocaleTimeString()}`;
      chrome.runtime.sendMessage({ message: 'clear:errorCount' }, response => {
        if (chrome.runtime.lastError) {
          showMessage(chrome.runtime.lastError.message || 'Unable to clear saved request errors.', 'error');
        } else if (response?.error) {
          showMessage(response.error, 'error');
        }
      });
      break;

    case 'copy':
      copy(getActiveLogData())
      break;

    case 'download':
      download(getActiveLogData())
      break;

    case 'settings':
      modalSettings.classList.remove('d-none')
      break;

    case 'close-settings':
      modalSettings.classList.add('d-none');
      break;

    default:
      break;
  }

  function getActiveLogData() {
    const isErrorsTab = document.getElementById('tab-errors')?.getAttribute('aria-selected') === 'true';
    const activeList = document.getElementById(isErrorsTab ? 'list-webResponse' : 'list-webResponse-success') as HTMLElement;
    return getWebResponseDetailsData(activeList);
  }

}