import webResponseList from "../dom/webResponseList";
import getWebResponseDetailsData from "../utils/getWebResponseDetailsData";

const parentEL = document.getElementById('list-webResponse-filter')!;

export default function onSearch(e: Event) {
  if (e.type === 'submit') e.preventDefault();

  const form = e.currentTarget as HTMLFormElement;
  const url = (form.elements.namedItem('url') as HTMLInputElement).value.trim().toLowerCase();
  const tag = (form.elements.namedItem('tag') as HTMLSelectElement).value;
  const errname = (form.elements.namedItem('errname') as HTMLSelectElement).value;
  const isErrorTab = document.getElementById('tab-errors')?.getAttribute('aria-selected') === 'true';
  const activeList = document.getElementById(isErrorTab ? 'list-webResponse' : 'list-webResponse-success') as HTMLElement;
  if (!url && tag === 'ALL' && (!isErrorTab || errname === 'ALL')) {
    parentEL.replaceChildren();
    parentEL.classList.add('d-none');
    return;
  }

  const errorFilter = !isErrorTab || errname === 'ALL' ? '' : errname.toLowerCase();
  let data = getWebResponseDetailsData(activeList);
  parentEL.classList.remove('d-none');
  parentEL.innerHTML = '';

  if (errorFilter) data = data.filter(v => 'error' in v && (v.error || '').toLowerCase().includes(errorFilter));
  if (tag !== 'ALL') data = data.filter(v => (v.type || '').toLowerCase() === tag.toLowerCase());

  const results = data.filter(details => details.url.toLowerCase().includes(url));
  results.forEach(details => webResponseList(details, parentEL));

  if (!results.length) {
    const emptyState = document.createElement('li');
    emptyState.className = 'empty-state';
    emptyState.textContent = 'No requests match these filters.';
    parentEL.append(emptyState);
  }
}