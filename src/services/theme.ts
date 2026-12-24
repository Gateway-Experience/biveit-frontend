import _ from 'lodash';

// The query param that carries a theme picked on the landing site or here to the other (?theme=dark): they're on
// different domains, so neither can read what the other stored. Must match THEME_PARAM in biveit-landing.
const _THEME_PARAM = 'theme';
// Where next-themes (ThemeProvider) keeps the choice: its default key.
const _STORAGE_KEY = 'theme';
const _CHOICES = ['light', 'dark', 'system'];

// Takes on a theme carried here in the URL, and drops it from the address: left there, a reload would bring it back over
// a later pick. Run before the app renders (main.tsx), so next-themes starts from it.
function adoptThemeFromUrl() {
  const url = new URL(window.location.href);
  const choice = url.searchParams.get(_THEME_PARAM);
  if (choice === null) {
    return;
  }
  if (_.includes(_CHOICES, choice)) {
    try {
      window.localStorage.setItem(_STORAGE_KEY, choice);
    } catch {
      // Storage blocked: the app follows the device.
    }
  }
  url.searchParams.delete(_THEME_PARAM);
  window.history.replaceState(window.history.state, '', url);
}

// `url` (the landing site) with the theme picked here added. Nothing picked: as it was.
function withThemeChoice(url: string) {
  let choice: string | null = null;
  try {
    choice = window.localStorage.getItem(_STORAGE_KEY);
  } catch {
    // Storage blocked: nothing to carry.
  }
  if (!choice) {
    return url;
  }
  const target = new URL(url, window.location.href);
  target.searchParams.set(_THEME_PARAM, choice);
  return target.href;
}

export { adoptThemeFromUrl, withThemeChoice };
