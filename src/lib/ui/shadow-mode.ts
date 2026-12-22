// Closed, so the page's own scripts cannot read a summary or press our buttons.
// The browser tests build with `--mode e2e` and need to look inside.
export const shadowMode = import.meta.env.MODE === 'e2e' ? 'open' : 'closed';
