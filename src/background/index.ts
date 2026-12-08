import onErrorOccurred from "./events/onErrorOccurred";
import onRequestCompleted from "./events/onRequestCompleted";
import onMessages from "./events/onMessages";

chrome.webRequest.onErrorOccurred.addListener(onErrorOccurred, { urls: ["<all_urls>"] });
chrome.webRequest.onCompleted.addListener(onRequestCompleted, { urls: ["<all_urls>"] });
chrome.runtime.onMessage.addListener(onMessages);
chrome.runtime.setUninstallURL('https://haikel-fazzani.deno.dev');