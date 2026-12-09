import defaultCSS from './themes/default.css?inline';
import lightBlueCSS from './themes/light-blue.css?inline';
import darkLavenderCSS from './themes/dark-lavender.css?inline';
import forestSageCSS from './themes/forest-sage.css?inline';
import mintMistCSS from './themes/mint-mist.css?inline';

export const THEME_STORAGE_KEY = 'color-theme';

export const THEME_IDS = Object.freeze({
  DEFAULT: 'default',
  LIGHT_BLUE: 'light-blue',
  DARK_LAVENDER: 'dark-lavender',
  FOREST_SAGE: 'forest-sage',
  MINT_MIST: 'mint-mist',
});

export const THEMES = Object.freeze([
  { id: THEME_IDS.DEFAULT, label: 'Dandy Doer Original', css: defaultCSS },
  { id: THEME_IDS.LIGHT_BLUE, label: 'Light Blue', css: lightBlueCSS },
  { id: THEME_IDS.DARK_LAVENDER, label: 'Dark Lavender', css: darkLavenderCSS },
  { id: THEME_IDS.FOREST_SAGE, label: 'Forest Sage', css: forestSageCSS },
  { id: THEME_IDS.MINT_MIST, label: 'Mint Mist', css: mintMistCSS },
]);

export function normalizeTheme(value) {
  return THEMES.some(({ id }) => id === value) ? value : THEME_IDS.DEFAULT;
}

export function getColorTheme(storageKey = THEME_STORAGE_KEY) {
  try {
    return normalizeTheme(localStorage.getItem(storageKey));
  } catch {
    return THEME_IDS.DEFAULT;
  }
}

export function applyThemeCSS() {
  return THEMES.map(({ id, css }) => {
    if (id === THEME_IDS.DEFAULT) return css;

    if (!/:root\s*\{/.test(css)) {
      throw new Error(`Missing :root selector for theme: ${id}`);
    }

    return css.replace(/:root\s*\{/, `:root[data-theme="${id}"] {`);
  }).join('\n');
}
