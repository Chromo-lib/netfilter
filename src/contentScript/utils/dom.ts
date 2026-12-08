export function getEL<T extends Element = HTMLElement>(selector: string) { return document.querySelector<T>(selector); }

export function getAttr(el: Element | null, attr: string): string {
  return el?.getAttribute(attr) ?? '0';
}

export function hideEL(cls: string) {
  const el = getEL(cls)
  if (el) el.style.setProperty('display', 'none', 'important')
}

export function showEL(cls: string) {
  const el = getEL(cls)
  if (el) el.style.setProperty('display', 'block', 'important')
}

export function invokeClick(cls: string) {
  const el = getEL(cls)
  if (el) {
    el.click();
    return true;
  }
  return false;
}