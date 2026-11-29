export const THEME_STORAGE_KEY = "yearbook-theme";

/**
 * Runs in <head> before the page paints: uses the saved choice, otherwise the
 * device setting, so there's no flash of the wrong theme.
 */
export const themeScript = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme="light"}})()`;
