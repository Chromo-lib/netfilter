type Theme = 'dark' | 'light';
type EditorSettings = { fontSize: number; theme: Theme };

const defaults: EditorSettings = { fontSize: 14, theme: 'dark' };

function readSettings(): EditorSettings {
  const saved = localStorage.getItem('settings');
  if (!saved) return { ...defaults };

  try {
    const parsed = JSON.parse(saved);
    const fontSize = Number(parsed.fontSize);
    return {
      fontSize: Number.isFinite(fontSize) ? Math.min(24, Math.max(11, fontSize)) : defaults.fontSize,
      theme: parsed.theme === 'light' ? 'light' : 'dark'
    };
  } catch (error) {
    console.error('Unable to load saved editor settings.', error);
    return { ...defaults };
  }
}

function applySettings(value: EditorSettings) {
  document.body.style.fontSize = `${value.fontSize}px`;
  document.body.style.filter = value.theme === 'dark' ? '' : 'invert(1)';
  (document.getElementById('fontSize') as HTMLInputElement).value = String(value.fontSize);
  (document.getElementById('theme') as HTMLSelectElement).value = value.theme;
}

export default function settings() {
  return {
    load() {
      applySettings(readSettings());
    },

    set(value: EditorSettings) {
      const next = {
        fontSize: Math.min(24, Math.max(11, value.fontSize)),
        theme: value.theme
      };
      applySettings(next);
      localStorage.setItem('settings', JSON.stringify(next));
    }
  };
}
