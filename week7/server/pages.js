const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// A small standalone page for 404 and 410 answers
export function messagePage(title, message) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0f0c08;color:#efe7d6;font:16px/1.6 system-ui,sans-serif;padding:1.5rem;text-align:center}
main{max-width:30rem}h1{font:600 2rem Georgia,serif;margin:0 0 .5rem}p{color:#a79d88;margin:0 0 1.5rem}
a{display:inline-block;background:#c9a24a;color:#0f0c08;padding:.65rem 1.3rem;font-weight:600;text-decoration:none}</style></head>
<body><main><h1>${esc(title)}</h1><p>${esc(message)}</p><a href="/">Create a short link</a></main></body></html>`;
}

export const STATUS_PAGES = {
  notfound: [404, 'Link not found', 'This short link does not exist. It may have been deleted or mistyped.'],
  expired: [410, 'This link has expired', 'The owner set this link to stop working after a certain time.'],
  limit: [410, 'Click limit reached', 'This link has reached the number of visits its owner allowed.'],
  disabled: [410, 'This link is turned off', 'The owner has switched this link off.'],
};
