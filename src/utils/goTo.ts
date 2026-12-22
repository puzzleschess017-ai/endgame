import { currentLang } from '../i18n';
import { localizedHref } from '../i18n/paths.ts';

/**
 * Goes to another page of the site without loading it again (after signing in): the page on the screen stays until the
 * new one is ready, instead of a blank screen and the loading logo. src/main.tsx listens for `popstate`.
 */
export function goTo(href: string): void {
  const target = localizedHref(currentLang, href);
  // The page that is open would not be mounted again: that one is loaded afresh.
  if (new URL(target, window.location.href).pathname === window.location.pathname) {
    window.location.assign(target);
    return;
  }
  window.history.pushState(null, '', target);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
