import { modalSettings } from "../constants";
import settings from "../utils/settings";

export default function onSettings(e: any) {
  e.preventDefault();

  const elements = e.target.elements;
  const fontSize = Number(elements.namedItem('fontSize').value);
  const theme = elements.namedItem('theme').value as string;
  if (!Number.isFinite(fontSize) || fontSize < 11 || fontSize > 24 || !['dark', 'light'].includes(theme)) return;

  settings().set({ fontSize, theme: theme === 'light' ? 'light' : 'dark' });

  modalSettings.classList.add('d-none');
}