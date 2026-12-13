// NextExecs web server (Hostinger Node.js Web App, or any Node 22+ host).
// Serves the built app in public/ with security headers, the invite route, robots.txt, the
// certificate verification page and the draft legal pages. Build first: npm run build.
import express from 'express';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname, join} from 'node:path';
import {timingSafeEqual} from 'node:crypto';
import invite, {serviceClient} from './api/invite.js';
import {robots, verifyPage, legalPage} from './api/_lib/site-pages.js';
import {isPublic} from './api/_lib/html.js';

const ROOT = dirname(fileURLToPath(import.meta.url));
const PUBLIC = join(ROOT, 'public');

// Only this site and Supabase. No third-party scripts, fonts or images.
export const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self' https://*.supabase.co wss://*.supabase.co; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";

// Pages the app renders in the browser (deep links load index.html). Keep vercel.json's rewrites in step.
export const APP_ROUTES = /^\/(programmes|modules(\/[a-z0-9-]+)?|self-assessment|roles|sign-in|app(\/.*)?|faculty(\/.*)?)\/?$/;

const safeEqual = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
};

export function createApp({env = process.env, db = () => serviceClient(env), inviteHandler = invite} = {}) {
  let canonical = '';
  try { canonical = new URL(env.SITE_URL || '').host; } catch {}

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);

  app.use((req, res, next) => {
    if (canonical && req.hostname === 'www.' + canonical) return res.redirect(308, 'https://' + canonical + req.originalUrl);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Strict-Transport-Security', 'max-age=31536000');
    res.setHeader('Content-Security-Policy', CSP);
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (!isPublic(env)) res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    next();
  });

  app.get('/healthz', (req, res) => res.type('text/plain').set('Cache-Control', 'no-store').send('ok'));

  // Staging lock: with STAGING_PASSWORD set, the whole site asks for it (any user name).
  if (env.STAGING_PASSWORD) {
    app.use((req, res, next) => {
      const [, b64 = ''] = String(req.headers.authorization || '').split(' ');
      const pass = Buffer.from(b64, 'base64').toString().split(':').slice(1).join(':');
      if (req.path.startsWith('/api/') || safeEqual(pass, env.STAGING_PASSWORD)) return next();
      res.set('WWW-Authenticate', 'Basic realm="NextExecs staging", charset="UTF-8"').status(401).type('text/plain').send('Staging site: password required.');
    });
  }

  app.get('/robots.txt', (req, res) => res.type('text/plain').send(robots(env)));
  app.get(['/privacy', '/terms'], (req, res) => res.type('html').send(legalPage(req.path.slice(1), env)));
  app.get('/verify/:code', async (req, res) => {
    const {status, html} = await verifyPage(req.params.code, db(), env);
    res.status(status).type('html').set('Cache-Control', 'no-store').send(html);
  });

  const api = handler => async (req, res) => {
    try { await handler(req, res); }
    catch (e) { console.error(req.path, e); if (!res.headersSent) res.status(500).json({error: 'Server error'}); else res.end(); }
  };
  app.post('/api/invite', express.json({limit: '64kb'}), api(inviteHandler));
  app.all('/api/*splat', (req, res) => res.status(404).set('Cache-Control', 'no-store').json({error: 'Not found'}));

  app.use(express.static(PUBLIC, {
    index: 'index.html',
    setHeaders(res, path) {
      const rel = path.slice(PUBLIC.length).replace(/\\/g, '/');
      if (rel === '/config.js' || rel === '/index.html') res.setHeader('Cache-Control', 'no-store');
    },
  }));
  app.get(APP_ROUTES, (req, res) => res.set('Cache-Control', 'no-store').sendFile(join(PUBLIC, 'index.html')));
  app.use((req, res) => res.status(404).type('text/plain').send('Not found'));
  return app;
}

// Vercel imports this file and serves its default export as one function (static files in
// public/ go straight from Vercel's CDN; see vercel.json). Hostinger and local runs start it below.
const app = createApp();
export default app;

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (!existsSync(join(PUBLIC, 'index.html'))) console.warn('public/index.html is missing: run "npm run build" first.');
  const port = Number(process.env.PORT) || 3000;
  app.listen(port, () => console.log(`NextExecs listening on port ${port}${isPublic() ? '' : ' (private preview: not indexed)'}`));
}
