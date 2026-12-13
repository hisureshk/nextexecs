// Small helpers for the server-rendered pages (verify, legal drafts). These pages need no
// JavaScript, so link previews and screen readers get the full text.
import {PREVIEW_BANNER} from '../../content/legal.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
// SITE_URL wins; on Vercel without it, the project's production address (e.g. nextexecs.vercel.app).
export const siteUrl = (env = process.env) => String(env.SITE_URL || (env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + env.VERCEL_PROJECT_PRODUCTION_URL : '') || 'https://nextexecs.io').replace(/\/+$/, '');
// Nothing is public until counsel signs off: SITE_PUBLIC=1 is set only after that.
export const isPublic = (env = process.env) => env.SITE_PUBLIC === '1';

export function frame({title, description = '', body, env = process.env}) {
  const preview = isPublic(env) ? '' : `<div class="nx-preview" role="note">${esc(PREVIEW_BANNER)}</div>`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · NextExecs</title>
<meta name="description" content="${esc(description)}">
${isPublic(env) ? '' : '<meta name="robots" content="noindex, nofollow">'}
<link rel="icon" href="/brand/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/app.css">
</head>
<body>
${preview}
<header class="nx-mast nx-mast--slim"><div class="nx-wrap"><a class="nx-wordmark" href="/">NEXTEXECS</a></div></header>
<main class="nx-wrap nx-page">${body}</main>
<footer class="nx-foot"><div class="nx-wrap"><span>© ${new Date().getFullYear()} NextExecs</span> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a></div></footer>
</body>
</html>`;
}
