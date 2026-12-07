// The browser tab title of a page. The server already writes each page's own title and description into the
// HTML (server/seo.ts), and those are what search engines index, so the app keeps them. It only sets a title
// where the server did not (a page the server has no entry for, or the app running without the server).

/** True when the server wrote this page's head: renderPage always adds the robots tag. */
function serverWroteHead(): boolean {
  return typeof document !== 'undefined' && document.querySelector('meta[name="robots"]') !== null;
}

export function setPageTitle(title: string): void {
  if (typeof document === 'undefined' || serverWroteHead()) return;
  document.title = title;
}
