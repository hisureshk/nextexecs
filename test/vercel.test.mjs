// vercel.json repeats some of the server's rules, because on Vercel the static files in public/
// are served by the CDN without passing through Express. These tests keep the two in step.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CSP, APP_ROUTES} from '../server.mjs';

const cfg = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url)));
const all = cfg.headers.find(h => h.source === '/(.*)').headers;
const header = k => all.find(h => h.key === k)?.value;

test('every response on Vercel carries the same security policy as the server', () => {
  assert.equal(header('Content-Security-Policy'), CSP);
  assert.equal(header('X-Content-Type-Options'), 'nosniff');
});

test('nothing on Vercel is indexable before launch', () => {
  // Remove this header (and this test) only after counsel signs off and SITE_PUBLIC=1 is set.
  assert.equal(header('X-Robots-Tag'), 'noindex, nofollow');
});

test('every app route the server knows is rewritten to the app shell on Vercel', () => {
  const toRegex = src => new RegExp('^' + src.replace(/:path\*/g, '.*').replace(/:[a-z]+/g, '[^/]+') + '$');
  const rewrites = cfg.rewrites.filter(r => r.destination === '/index.html').map(r => toRegex(r.source));
  for (const p of ['/programmes', '/modules', '/modules/ai-strategy-portfolio-economics', '/self-assessment', '/roles', '/sign-in', '/app', '/app/cohort/x', '/app/certificate/NX-AAAAA-BBBBB', '/faculty', '/faculty/cohort/x']) {
    assert.ok(APP_ROUTES.test(p), `server: ${p}`);
    assert.ok(rewrites.some(r => r.test(p)), `vercel.json: ${p}`);
  }
});
