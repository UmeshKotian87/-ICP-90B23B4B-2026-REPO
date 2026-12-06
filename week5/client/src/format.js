export const formatDate = d =>
  d ? new Date(d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '';

// True when the editor holds no real text (for example just "<p></p>")
export const isEmptyHtml = html => !String(html || '').replace(/<[^>]*>/g, '').trim();
