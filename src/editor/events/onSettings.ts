import { modalSettings } from "../constants";
import settings from "../utils/settings";

export default function onSettings(e: any) {
  e.preventDefault();

  const elements = e.target.elements;
  const fontSize = Number(elements.namedItem('fontSize').value);
  const theme = elements.namedItem('theme').value as string;
  const preserveLogLimit = Number(elements.namedItem('preserveLogLimit').value);
  if (!Number.isFinite(fontSize) || fontSize < 11 || fontSize > 24 || !['dark', 'light'].includes(theme)) return;

  settings().set({
    fontSize,
    theme: theme === 'light' ? 'light' : 'dark',
    compactMode: (elements.namedItem('compactMode') as HTMLInputElement).checked,
    showTimestamp: (elements.namedItem('showTimestamp') as HTMLInputElement).checked,
    showRequestMethod: (elements.namedItem('showRequestMethod') as HTMLInputElement).checked,
    showInitiator: (elements.namedItem('showInitiator') as HTMLInputElement).checked,
    showIp: (elements.namedItem('showIp') as HTMLInputElement).checked,
    autoClearFilters: (elements.namedItem('autoClearFilters') as HTMLInputElement).checked,
    preserveLogLimit: Number.isFinite(preserveLogLimit) ? preserveLogLimit : 500
  });

  modalSettings.classList.add('d-none');
}