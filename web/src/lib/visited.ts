let last = '';
let pages = 0;

/** Counts the pages opened since the site was loaded. Called by the site layout. */
export function pageOpened(path: string): void {
  if (path !== last) pages++;
  last = path;
}

/** True when the browser's Back leads to a page of this site. */
export const cameFromThisSite = () => pages > 1;
