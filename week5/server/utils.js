import sanitizeHtml from 'sanitize-html';

export const slugify = s =>
  String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'item';

// Adds -2, -3 ... until the slug is unused
export async function uniqueSlug(Model, base, excludeId) {
  const root = slugify(base);
  let slug = root;
  let n = 1;
  while (await Model.exists({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })) {
    n += 1;
    slug = `${root}-${n}`;
  }
  return slug;
}

// Post content is HTML from the editor. Only these tags survive, so no script can be stored.
export const cleanHtml = html =>
  sanitizeHtml(String(html || ''), {
    allowedTags: ['h2', 'h3', 'p', 'br', 'strong', 'em', 's', 'u', 'ul', 'ol', 'li', 'blockquote', 'code', 'pre', 'a', 'hr'],
    allowedAttributes: { a: ['href', 'target', 'rel'] },
    allowedSchemes: ['http', 'https', 'mailto'],
    transformTags: { a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer', target: '_blank' }) },
  });

export const textOf = html =>
  sanitizeHtml(String(html || ''), { allowedTags: [], allowedAttributes: {} })
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const readingTime = html =>
  Math.max(1, Math.round(textOf(html).split(' ').filter(Boolean).length / 200));

export const escapeRegex = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Lets async route handlers send errors to the error middleware
export const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
