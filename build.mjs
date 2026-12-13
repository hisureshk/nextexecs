// Builds the site into public/. SUPABASE_URL and SUPABASE_ANON_KEY (from the environment,
// e.g. GitHub secrets) go into public/config.js. Without them the app runs in demo mode:
// public pages work and the signed-in screens use sample data held in the browser.
import {build} from 'esbuild';
import {writeFileSync, mkdirSync, rmSync, cpSync, existsSync, readFileSync} from 'node:fs';

rmSync('public', {recursive: true, force: true});
mkdirSync('public', {recursive: true});
await build({
  entryPoints: ['src/main.jsx'],
  bundle: true, minify: true, format: 'iife', target: 'es2020',
  jsx: 'automatic', loader: {'.js': 'jsx', '.woff2': 'file', '.woff': 'file'},
  assetNames: 'fonts/[name]-[hash]',
  define: {'process.env.NODE_ENV': '"production"'},
  outfile: 'public/app.js',
  logLevel: 'info',
});
// Until launch (SITE_PUBLIC=1) the page tells search engines not to index it.
const shell = readFileSync('web/index.html', 'utf8');
writeFileSync('public/index.html', process.env.SITE_PUBLIC === '1' ? shell.replace(/<meta name="robots"[^>]*>\n/, '') : shell);
cpSync('web/brand', 'public/brand', {recursive: true});

const url = process.env.SUPABASE_URL || '';
const key = process.env.SUPABASE_ANON_KEY || '';
// The browser build may only carry the publishable (anon) key.
const jwtRole = k => { try { return JSON.parse(Buffer.from(k.split('.')[1], 'base64url').toString()).role; } catch { return ''; } };
if (/^sb_secret_/.test(key) || jwtRole(key) === 'service_role') {
  console.error('SUPABASE_ANON_KEY holds a secret key. Use the publishable (anon) key instead.');
  process.exit(1);
}
if (!url || !key) console.warn('SUPABASE_URL / SUPABASE_ANON_KEY not set: building in demo mode (sample data, no sign-in).');
writeFileSync('public/config.js', 'window.NEXTEXECS_CONFIG = ' + JSON.stringify({
  supabaseUrl: url, supabaseAnonKey: key,
  siteUrl: String(process.env.SITE_URL || 'https://nextexecs.io').replace(/\/+$/, ''),
  contactEmail: process.env.CONTACT_EMAIL || '',
  public: process.env.SITE_PUBLIC === '1',
  // Testing only: personal email addresses may be invited (see content/email-policy.js).
  allowPublicEmails: process.env.ALLOW_PUBLIC_EMAILS === '1',
}) + ';\n');
console.log('Built public/' + (existsSync('public/app.css') ? ' (app.js, app.css)' : ''));
