// robots.txt, the certificate verification page and the draft legal pages.
//
// Gate: until SITE_PUBLIC=1 (set only after counsel signs off and the name is cleared), robots.txt
// disallows everything, every response carries X-Robots-Tag: noindex, and pages show a preview banner.
// The legal pages are DRAFTS until LEGAL_REVIEWED=1: fill in the [bracketed] details with counsel.
import {esc, frame, isPublic, siteUrl} from './html.js';
import {DISCLAIMER_CERTIFICATE} from '../../content/legal.js';

export const robots = (env = process.env) => isPublic(env)
  ? `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /app\nDisallow: /faculty\n\nSitemap: ${siteUrl(env)}/sitemap.xml\n`
  : 'User-agent: *\nDisallow: /\n';

const PROGRAMME = {cohort: 'AI Strategy and Governance Cohort (six weeks)', workshop: 'AI Strategy and Governance Workshop (half day)'};

export async function verifyPage(code, db, env = process.env) {
  const c = String(code || '').toUpperCase();
  let row = null;
  if (/^NX-[A-Z0-9]{5}-[A-Z0-9]{5}$/.test(c) && db) {
    const {data} = await db.rpc('verify_certificate', {p_code: c});
    row = Array.isArray(data) ? data[0] : data;
  }
  if (!row) {
    return {status: 404, html: frame({env, title: 'Certificate not found', body: `
<p class="nx-kicker">Certificate check</p>
<h1 class="nx-h1">No certificate with this code</h1>
<p>Check the code on the certificate (it looks like NX-ABCDE-12345). If it still does not match, contact NextExecs.</p>`})};
  }
  const issued = new Date(row.issued_at).toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'});
  return {status: 200, html: frame({env, title: `Certificate ${row.code}`, description: `Certificate of completion ${row.code}`, body: `
<p class="nx-kicker">Certificate check · ${esc(row.code)}</p>
${row.revoked
    ? `<h1 class="nx-h1">This certificate has been withdrawn</h1><p>It is no longer valid.</p>`
    : `<h1 class="nx-h1">Valid certificate of completion</h1>
<dl class="nx-facts">
<dt>Name</dt><dd>${esc(row.name_shown)}</dd>
<dt>Programme</dt><dd>NextExecs ${esc(PROGRAMME[row.programme] || row.programme)}</dd>
<dt>Dates</dt><dd>${esc(row.dates_text)}</dd>
<dt>Issued</dt><dd>${esc(issued)}</dd>
</dl>`}
<p class="nx-fine">${esc(DISCLAIMER_CERTIFICATE)}</p>`})};
}

const DRAFT = env => env.LEGAL_REVIEWED === '1' ? '' :
  '<p class="nx-draft" role="note"><b>Draft awaiting legal review.</b> This text is a placeholder and is not in force.</p>';

export const LEGAL = {
  privacy: {title: 'Privacy notice', body: `
<p>[Legal entity name], [registered address] ("NextExecs") runs this site and its learning platform.</p>
<h2>What we collect and why</h2>
<ul>
<li><b>Programme participants:</b> name, work email, job title, organisation, cohort membership, attendance, lesson progress, knowledge-check results and links your team submits. We use these to deliver the programme your organisation contracted for and to issue certificates of completion. Kept for the engagement plus 12 months.</li>
<li><b>Session recordings:</b> only with everyone's written consent; kept for 90 days unless your organisation asks otherwise.</li>
<li><b>Readiness self-assessment:</b> your answers stay in your browser and are not sent to us.</li>
</ul>
<p>We do not ask you to upload your organisation's documents: deliverables are links to your own files.</p>
<h2>Who processes data for us</h2>
<p>[Vendor list: hosting, database and sign-in, email, video, payments], each under data-processing terms.</p>
<h2>Your rights</h2>
<p>[Rights under GDPR, UK GDPR and US state privacy laws, and how to exercise them.] Contact: [privacy contact email].</p>
<h2>Cookies</h2>
<p>The platform uses only the storage needed to keep you signed in. [Cookie and analytics approach, once decided.]</p>`},
  terms: {title: 'Terms of use', body: `
<p>[Terms of use for the platform, to be drafted by counsel.]</p>
<h2>Educational content</h2>
<p>Programme content is educational. It is not legal, compliance or financial advice.</p>
<h2>Certificates</h2>
<p>A NextExecs certificate of completion records attendance and completion of programme work. It is not a certification of competence or compliance, and NextExecs is not a certification or accreditation body.</p>
<h2>Your organisation's material</h2>
<p>Your team's deliverables belong to your organisation and stay in its own files.</p>`},
};

export function legalPage(kind, env = process.env) {
  const p = LEGAL[kind];
  return frame({env, title: p.title, body: `<p class="nx-kicker">Legal</p><h1 class="nx-h1">${esc(p.title)}</h1>${DRAFT(env)}<div class="nx-prose">${p.body}</div>`});
}
