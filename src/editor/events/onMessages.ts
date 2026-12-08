import webResponseList from "../dom/webResponseList";
import showMessage from "../utils/showMessage";

export default function onMessages(request: any, _: any, sendResponse: any) {
  sendResponse('');

  const { message, details, rules } = request;

  if (message && message !== 'request:completed') {
    showMessage(message?.replace(':webResponseErrorDetails', ''), 'info');
  }

  if (details) {
    if (message === 'request:completed') {
      webResponseList(details, document.getElementById('list-webResponse-success')!);
    } else {
      webResponseList(details);
    }
    return true;
  }

  if (rules) {
    showMessage(JSON.stringify(rules, null, 2), 'info');
    return true;
  }
}