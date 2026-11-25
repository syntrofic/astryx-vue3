import {ref, watch} from 'vue';
import {isPreviewTheme, type PreviewMode, type PreviewThemeName} from './previewShellData';

const themeKey = 'astryx-sandbox-theme';
const modeKey = 'astryx-sandbox-mode';

export function readSandboxPreference(key: string) {
  try { return window.localStorage.getItem(key); } catch { return null; }
}

export function writeSandboxPreference(key: string, value: string) {
  try { window.localStorage.setItem(key, value); } catch { /* Storage can be disabled. */ }
}

const initialTheme = readSandboxPreference(themeKey);
export const sandboxThemeName = ref<PreviewThemeName>(isPreviewTheme(initialTheme) ? initialTheme : 'neutral');
export const sandboxMode = ref<PreviewMode>(readSandboxPreference(modeKey) === 'dark' ? 'dark' : 'light');

watch(sandboxThemeName, theme => writeSandboxPreference(themeKey, theme));
watch(sandboxMode, mode => writeSandboxPreference(modeKey, mode));
