import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkAll, checkText} from '../scripts/check-content.mjs';
import {recommend, THEMES} from '../content/assessment.js';
import {parsePeople} from '../src/people.js';
import {MODULES} from '../content/modules.js';

test('current content passes the claims check', () => {
  assert.deepEqual(checkAll({today: '2026-12-13'}), []);
});

test('claims check catches certification, accreditation, benchmark and unsourced statistics', () => {
  assert.equal(checkText('x', 'Leaders who finish are certified in AI governance.').length, 1);
  assert.equal(checkText('x', 'An ISO-approved programme.').length, 1);
  assert.equal(checkText('x', 'Read our 2027 readiness benchmark.').length, 1);
  assert.equal(checkText('x', '78% of boards lack an AI policy.').length, 1);
  assert.equal(checkText('x', 'Earn 24 CPE credits.').length, 1);
});

test('claims check allows negated teaching sentences and fixed disclaimers', () => {
  assert.deepEqual(checkText('x', 'Completing this programme does not certify you or your organisation.'), []);
  assert.deepEqual(checkText('x', 'NextExecs is not a certification or accreditation body.'), []);
  assert.deepEqual(checkText('case', 'The insurer has 2,400 staff and cut 50% of pilots.', {allowStats: true}), []);
});

test('an overdue review fails the check', () => {
  assert.ok(checkAll({today: '2099-01-01'}).some(p => /review overdue/.test(p)));
});

test('every law module is dated and sourced', () => {
  for (const m of MODULES.filter(x => x.law)) {
    assert.match(m.lawAsOf, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(m.sources.length > 0 && m.sources.every(s => s.url.startsWith('https://')));
  }
});

test('self-assessment recommends the least developed themes and a format', () => {
  const answers = {};
  THEMES.forEach((t, ti) => t.questions.forEach((_, qi) => { answers[`${ti}.${qi}`] = ti < 3 ? 0 : 3; }));
  const r = recommend(answers);
  assert.equal(r.format, 'cohort');
  assert.deepEqual(r.modules, ['m1', 'm2', 'm3']);
  assert.equal(recommend({}), null);
  const strong = Object.fromEntries(Object.keys(answers).map(k => [k, 3]));
  assert.equal(recommend(strong).format, 'workshop');
});

test('pasted invite rows are parsed, with a header row skipped', () => {
  assert.deepEqual(parsePeople('email,name,role,team\njo@x.com, Jo Smith, participant, Team A\nsam@x.com\tSam\tsponsor\n\n'), [
    {email: 'jo@x.com', name: 'Jo Smith', role: 'participant', team: 'Team A'},
    {email: 'sam@x.com', name: 'Sam', role: 'sponsor', team: ''},
  ]);
});
