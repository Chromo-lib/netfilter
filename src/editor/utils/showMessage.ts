import { snackbar, snackbarCode } from "../constants";

export type MessageType = 'success' | 'error' | 'info';

export default function showMessage(message: string, type: MessageType = 'info') {
  snackbar.dataset.type = type;
  snackbar.setAttribute('role', type === 'error' ? 'alert' : 'status');
  snackbar.setAttribute('aria-live', type === 'error' ? 'assertive' : 'polite');
  snackbar.classList.remove('d-none');
  snackbarCode.textContent = message;
}
