// POST /api/invite: add people to a cohort, sending a sign-in invitation to anyone new.
// Body: {cohortId, people: [{email, name, role, team}]}  (at most 100 people)
// Faculty of the cohort may add participants and sponsors; only admins may add faculty.
// Uses the service-role key, so every check happens here before anything is written.
import {createClient} from '@supabase/supabase-js';
import {siteUrl} from './_lib/html.js';
import {isPublicEmail, allowPublicEmails, WORK_EMAIL_MESSAGE} from '../content/email-policy.js';

const EMAIL = /^[^\s@<>()",;]+@[^\s@<>()",;]+\.[^\s@<>()",;]+$/;
const ROLES = new Set(['participant', 'sponsor', 'faculty']);

let cached = null;
export function serviceClient(env = process.env) {
  if (cached) return cached;
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return null;
  cached = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {auth: {persistSession: false, autoRefreshToken: false}});
  return cached;
}

export function cleanPeople(list, {allowPublic = allowPublicEmails(process.env.ALLOW_PUBLIC_EMAILS)} = {}) {
  if (!Array.isArray(list) || list.length === 0) return {error: 'Add at least one person.'};
  if (list.length > 100) return {error: 'Invite at most 100 people at a time.'};
  const out = [], seen = new Set();
  for (const [i, p] of list.entries()) {
    const email = String(p?.email || '').trim().toLowerCase();
    const role = String(p?.role || 'participant').trim().toLowerCase();
    if (!EMAIL.test(email) || email.length > 254) return {error: `Row ${i + 1}: "${String(p?.email || '').slice(0, 80)}" is not an email address.`};
    if (!allowPublic && isPublicEmail(email)) return {error: `Row ${i + 1}: ${email}: ${WORK_EMAIL_MESSAGE}`};
    if (!ROLES.has(role)) return {error: `Row ${i + 1}: role must be participant, sponsor or faculty.`};
    if (seen.has(email)) continue;
    seen.add(email);
    out.push({email, role, name: String(p?.name || '').trim().slice(0, 120), team: role === 'participant' ? String(p?.team || '').trim().slice(0, 80) : ''});
  }
  return {people: out};
}

export function makeInvite(getDb = serviceClient) {
  return async function invite(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'POST') return res.status(405).json({error: 'Use POST'});
    const db = getDb();
    if (!db) return res.status(503).json({error: 'Invitations are not configured on this server.'});

    const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (!token) return res.status(401).json({error: 'Sign in first.'});
    const {data: who, error: authErr} = await db.auth.getUser(token);
    if (authErr || !who?.user) return res.status(401).json({error: 'Sign in again.'});
    const callerId = who.user.id;

    const cohortId = String(req.body?.cohortId || '');
    if (!/^[0-9a-f-]{36}$/i.test(cohortId)) return res.status(400).json({error: 'Unknown cohort.'});
    const {people, error} = cleanPeople(req.body?.people);
    if (error) return res.status(400).json({error});

    const [{data: me}, {data: membership}, {data: cohort}] = await Promise.all([
      db.from('profiles').select('is_admin').eq('id', callerId).maybeSingle(),
      db.from('cohort_members').select('role').eq('cohort_id', cohortId).eq('person_id', callerId).maybeSingle(),
      db.from('cohorts').select('id, name').eq('id', cohortId).maybeSingle(),
    ]);
    if (!cohort) return res.status(404).json({error: 'Unknown cohort.'});
    const isAdmin = !!me?.is_admin;
    if (!isAdmin && membership?.role !== 'faculty') return res.status(403).json({error: 'Only this cohort\'s faculty or an administrator can invite people.'});
    if (!isAdmin && people.some(p => p.role === 'faculty')) return res.status(403).json({error: 'Only an administrator can add faculty.'});

    const results = [];
    for (const p of people) {
      try {
        let {data: prof} = await db.from('profiles').select('id, full_name').eq('email', p.email).maybeSingle();
        let invited = false;
        if (!prof) {
          const {data, error: invErr} = await db.auth.admin.inviteUserByEmail(p.email, {data: {full_name: p.name}, redirectTo: siteUrl() + '/app'});
          if (invErr || !data?.user) throw new Error(invErr?.message || 'Invitation failed');
          prof = {id: data.user.id, full_name: p.name};
          invited = true;
        }
        if (p.name && !prof.full_name) await db.from('profiles').update({full_name: p.name}).eq('id', prof.id);
        const {error: memErr} = await db.from('cohort_members').upsert({cohort_id: cohortId, person_id: prof.id, role: p.role, team: p.team}, {onConflict: 'cohort_id,person_id'});
        if (memErr) throw new Error(memErr.message);
        results.push({email: p.email, ok: true, invited});
      } catch (e) {
        results.push({email: p.email, ok: false, error: String(e.message || e).slice(0, 200)});
      }
    }
    await db.from('audit_log').insert({actor: callerId, action: 'cohort.invite', target: cohortId, details: {count: results.filter(r => r.ok).length}});
    return res.status(200).json({results});
  };
}

export default makeInvite();
