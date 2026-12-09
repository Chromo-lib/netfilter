type Theme = 'dark' | 'light';
export type EditorSettings = {
  fontSize: number;
  theme: Theme;
  compactMode: boolean;
  showTimestamp: boolean;
  showRequestMethod: boolean;
  showInitiator: boolean;
  showIp: boolean;
  autoClearFilters: boolean;
  preserveLogLimit: number;
};

const defaults: EditorSettings = {
  fontSize: 14,
  theme: 'dark',
  compactMode: false,
  showTimestamp: true,
  showRequestMethod: true,
  showInitiator: true,
  showIp: true,
  autoClearFilters: true,
  preserveLogLimit: 500
};

export function readSettings(): EditorSettings {
  const saved = localStorage.getItem('settings');
  if (!saved) return { ...defaults };

  try {
    const parsed = JSON.parse(saved);
    const fontSize = Number(parsed.fontSize);
    const preserveLogLimit = Number(parsed.preserveLogLimit);
    return {
      fontSize: Number.isFinite(fontSize) ? Math.min(24, Math.max(11, fontSize)) : defaults.fontSize,
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      compactMode: parsed.compactMode === true,
      showTimestamp: parsed.showTimestamp !== false,
      showRequestMethod: parsed.showRequestMethod !== false,
      showInitiator: parsed.showInitiator !== false,
      showIp: parsed.showIp !== false,
      autoClearFilters: parsed.autoClearFilters !== false,
      preserveLogLimit: Number.isFinite(preserveLogLimit)
        ? Math.min(2000, Math.max(100, preserveLogLimit))
        : defaults.preserveLogLimit
    };
  } catch (error) {
    console.error('Unable to load saved editor settings.', error);
    return { ...defaults };
  }
}

function applySettings(value: EditorSettings) {
  document.body.style.fontSize = `${value.fontSize}px`;
  document.body.style.filter = value.theme === 'dark' ? '' : 'invert(1)';
  document.body.dataset.compactMode = String(value.compactMode);
  document.body.dataset.showTimestamp = String(value.showTimestamp);
  document.body.dataset.showMethod = String(value.showRequestMethod);
  document.body.dataset.showInitiator = String(value.showInitiator);
  document.body.dataset.showIp = String(value.showIp);
  (document.getElementById('fontSize') as HTMLInputElement).value = String(value.fontSize);
  (document.getElementById('theme') as HTMLSelectElement).value = value.theme;
  (document.getElementById('compactMode') as HTMLInputElement).checked = value.compactMode;
  (document.getElementById('showTimestamp') as HTMLInputElement).checked = value.showTimestamp;
  (document.getElementById('showRequestMethod') as HTMLInputElement).checked = value.showRequestMethod;
  (document.getElementById('showInitiator') as HTMLInputElement).checked = value.showInitiator;
  (document.getElementById('showIp') as HTMLInputElement).checked = value.showIp;
  (document.getElementById('autoClearFilters') as HTMLInputElement).checked = value.autoClearFilters;
  (document.getElementById('preserveLogLimit') as HTMLSelectElement).value = String(value.preserveLogLimit);
}

export default function settings() {
  return {
    load() {
      applySettings(readSettings());
    },

    set(value: EditorSettings) {
      const next = {
        fontSize: Math.min(24, Math.max(11, value.fontSize)),
        theme: value.theme,
        compactMode: value.compactMode,
        showTimestamp: value.showTimestamp,
        showRequestMethod: value.showRequestMethod,
        showInitiator: value.showInitiator,
        showIp: value.showIp,
        autoClearFilters: value.autoClearFilters,
        preserveLogLimit: Math.min(2000, Math.max(100, value.preserveLogLimit))
      };
      applySettings(next);
      localStorage.setItem('settings', JSON.stringify(next));
    }
  };
}
