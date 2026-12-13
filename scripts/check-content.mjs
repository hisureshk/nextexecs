// Claims check: enforces the business plan's legal rules on every piece of copy before it ships.
//  1. Modules that state law carry lawAsOf, nextReview and at least one source; no review is overdue.
//  2. No certification, accreditation, endorsement or "benchmark" wording outside the fixed disclaimers.
//  3. No statistics (percentages, "x in y" claims) outside fictional case studies.
//  4. Every module has outcomes, lessons, a three-question check whose answers exist, and a deliverable.
// Run: npm run check (CI runs it on every pull request). Exits non-zero on any problem.
import {readFileSync, readdirSync} from 'node:fs';
import {MODULES} from '../content/modules.js';
import {CASES} from '../content/cases.js';
import {ALL_DISCLAIMERS} from '../content/legal.js';

// [pattern, why, negatable]. A negatable rule is skipped in a sentence that negates it ("does not
// certify", "is not an accreditation body"), so the programme can still teach what certification is.
export const BANNED = [
  [/\b(is|are|get|become|be|been)\s+certified\b/i, 'implies certification', true],
  [/\bcertif(y|ies|ied)\s+(you|your|participants|leaders|teams|competence|compliance)\b/i, 'implies NextExecs certifies people or compliance', true],
  [/\baccredited\b(?!\s+(certification body|to audit))|\baccreditation\b/i, 'accreditation wording', true],
  [/\b(ISO|NIST|IEC)[-\s]?(approved|endorsed|partner|certified|accredited)\b/i, 'implies a standards-body relationship', true],
  [/\bofficial (partner|training)\b|\bendorsed by\b|\bapproved by\b/i, 'implies endorsement', true],
  [/\bbenchmark\b/i, '"benchmark" implies a study that does not exist yet', false],
  [/\bguarantee[sd]?\b/i, 'guarantee wording', false],
  [/\bCPE\b|\bCLE\b/, 'professional-credit claims are not allowed until actually obtained', false],
];
const NEGATED = /\b(not|never|no|nor|without)\b|n't\b/i;
const STAT = /\b\d+(\.\d+)?\s?%|\bper ?cent\b|\b\d+ (in|out of) \d+\b/i;

const strip = s => ALL_DISCLAIMERS.reduce((t, d) => t.split(d).join(' '), String(s)).replace(/<[^>]+>/g, ' ');
const walk = (v, out = [], path = '') => {
  if (typeof v === 'string') out.push([path, v]);
  else if (Array.isArray(v)) v.forEach((x, i) => walk(x, out, `${path}[${i}]`));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (k !== 'sources' && k !== 'url') walk(x, out, path ? `${path}.${k}` : k);
  return out;
};

export function checkText(where, text, {allowStats = false} = {}) {
  const problems = [];
  const t = strip(text);
  for (const sentence of t.split(/(?<=[.!?:;])\s+|\n+/)) {
    for (const [re, why, negatable] of BANNED) {
      if (re.test(sentence) && !(negatable && NEGATED.test(sentence))) problems.push(`${where}: ${why}: "${sentence.match(re)[0]}"`);
    }
  }
  if (!allowStats && STAT.test(t)) problems.push(`${where}: statistic without a source: "${t.match(STAT)[0]}"`);
  return problems;
}

export function checkAll({today = new Date().toISOString().slice(0, 10), extraFiles = []} = {}) {
  const problems = [];
  for (const m of MODULES) {
    if (m.law) {
      if (!m.lawAsOf) problems.push(`${m.id}: states law but has no lawAsOf date`);
      if (!m.sources?.length) problems.push(`${m.id}: states law but lists no sources`);
    }
    if (!m.nextReview) problems.push(`${m.id}: no nextReview date`);
    else if (m.nextReview < today) problems.push(`${m.id}: review overdue since ${m.nextReview}: re-check its content and dates`);
    if (!m.owner) problems.push(`${m.id}: no owner`);
    if (!m.outcomes?.length || !m.lessons?.length || !m.deliverable?.sections?.length) problems.push(`${m.id}: outcomes, lessons or deliverable missing`);
    if (m.check?.length !== 3) problems.push(`${m.id}: the knowledge check needs three questions`);
    for (const [i, q] of (m.check || []).entries()) if (!(q.answer >= 0 && q.answer < q.options.length)) problems.push(`${m.id}: check question ${i + 1} has no valid answer`);
    for (const [path, text] of walk(m)) problems.push(...checkText(`${m.id}.${path}`, text));
  }
  // Cases are fictional and labelled so, so their figures are allowed; the other rules still apply.
  for (const c of CASES) for (const [path, text] of walk(c)) problems.push(...checkText(`case ${c.id}.${path}`, text, {allowStats: true}));
  // Page copy in the app and server-rendered pages.
  for (const f of extraFiles) problems.push(...checkText(f, readFileSync(f, 'utf8').replace(/^\s*(import|\/\/).*$/gm, '')));
  return problems;
}

const COPY_FILES = [
  ...readdirSync('src').filter(f => f.endsWith('.jsx')).map(f => 'src/' + f),
  'content/programmes.js', 'content/assessment.js', 'api/_lib/site-pages.js',
];

if (import.meta.url === `file://${process.argv[1]}`) {
  const problems = checkAll({extraFiles: COPY_FILES});
  if (problems.length) {
    console.error(`Claims check failed (${problems.length}):\n- ` + problems.join('\n- '));
    process.exit(1);
  }
  console.log(`Claims check passed: ${MODULES.length} modules, ${CASES.length} cases, ${COPY_FILES.length} page files.`);
}
