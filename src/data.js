// Data layer. With Supabase configured (public/config.js) every call goes to the database, where
// row-level security decides what each person may read and write (supabase/migrations/001_core.sql).
// Without it the app runs in demo mode on sample data kept in memory, so the screens can be
// reviewed before the backend exists. Both implementations expose the same functions.
import {createClient} from '@supabase/supabase-js';
import {makeDemo} from './demo.js';

const cfg = window.NEXTEXECS_CONFIG || {};
export const CONFIG = cfg;
const sb = cfg.supabaseUrl && cfg.supabaseAnonKey
  ? createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {auth: {persistSession: true, detectSessionInUrl: true}})
  : null;
export const DEMO = !sb;

const must = ({data, error}) => { if (error) throw new Error(error.message); return data; };

function makeSupabase() {
  let session = null;
  const uid = () => session?.user?.id;
  return {
    demo: false,
    async init(onChange) {
      const {data} = await sb.auth.getSession();
      session = data.session;
      sb.auth.onAuthStateChange((_e, s) => { session = s; onChange(); });
      return !!session;
    },
    signedIn: () => !!session,
    // Invitation-only: sign-in links go only to people already invited. In testing mode
    // (ALLOW_PUBLIC_EMAILS=1) anyone may create an account by signing in; they see no cohort
    // until faculty add them. Supabase's own "Allow new users to sign up" must also be on for that.
    sendSignInLink: email => sb.auth.signInWithOtp({email, options: {shouldCreateUser: !!cfg.allowPublicEmails, emailRedirectTo: location.origin + '/app'}}).then(must),
    signOut: () => sb.auth.signOut(),
    me: async () => must(await sb.from('profiles').select('*').eq('id', uid()).single()),
    updateMe: async fields => must(await sb.from('profiles').update({...fields, updated_at: new Date().toISOString()}).eq('id', uid())),

    myMemberships: async () => must(await sb.from('cohort_members')
      .select('role, team, share_checks, cohort:cohorts(*, organisation:organisations(name))').eq('person_id', uid())),
    cohort: async id => {
      const [cohort, members, sessions, deliverables] = await Promise.all([
        sb.from('cohorts').select('*, organisation:organisations(name)').eq('id', id).single().then(must),
        sb.from('cohort_members').select('person_id, role, team, share_checks, person:profiles(full_name, email, job_title)').eq('cohort_id', id).then(must),
        sb.from('sessions').select('*').eq('cohort_id', id).order('starts_at').then(must),
        sb.from('deliverables').select('*').eq('cohort_id', id).then(must),
      ]);
      return {cohort, members, sessions, deliverables};
    },
    myAttendance: async () => must(await sb.from('attendance').select('session_id, present').eq('person_id', uid())),
    progress: async () => {
      const [lessons, checks] = await Promise.all([
        sb.from('lesson_progress').select('lesson_id').eq('person_id', uid()).then(must),
        sb.from('check_results').select('module_id, score, total').eq('person_id', uid()).then(must),
      ]);
      return {lessons: new Set(lessons.map(l => l.lesson_id)), checks: Object.fromEntries(checks.map(c => [c.module_id, c]))};
    },
    setLessonDone: async (lessonId, done) => done
      ? must(await sb.from('lesson_progress').upsert({person_id: uid(), lesson_id: lessonId}))
      : must(await sb.from('lesson_progress').delete().eq('person_id', uid()).eq('lesson_id', lessonId)),
    saveCheck: async (moduleId, score, total) => must(await sb.from('check_results').upsert({person_id: uid(), module_id: moduleId, score, total, submitted_at: new Date().toISOString()})),
    setShareChecks: async (cohortId, share) => must(await sb.from('cohort_members').update({share_checks: share}).eq('cohort_id', cohortId).eq('person_id', uid())),
    submitDeliverable: async (cohortId, moduleId, url) => must(await sb.rpc('submit_deliverable', {p_cohort: cohortId, p_module: moduleId, p_url: url})),
    myCertificates: async () => must(await sb.from('certificates').select('*').eq('person_id', uid()).is('revoked_at', null)),
    certificate: async code => must(await sb.from('certificates').select('*').eq('id', code).maybeSingle()),

    // Faculty and admin
    teaching: async me => me.is_admin
      ? must(await sb.from('cohorts').select('*, organisation:organisations(name)').order('starts_on', {ascending: false}))
      : (must(await sb.from('cohort_members').select('cohort:cohorts(*, organisation:organisations(name))').eq('person_id', uid()).eq('role', 'faculty'))).map(r => r.cohort),
    organisations: async () => must(await sb.from('organisations').select('*').order('name')),
    createOrganisation: async name => must(await sb.from('organisations').insert({name}).select().single()),
    createCohort: async c => must(await sb.from('cohorts').insert(c).select().single()),
    updateCohort: async (id, fields) => must(await sb.from('cohorts').update(fields).eq('id', id)),
    saveSession: async s => s.id
      ? must(await sb.from('sessions').update(s).eq('id', s.id))
      : must(await sb.from('sessions').insert(s)),
    deleteSession: async id => must(await sb.from('sessions').delete().eq('id', id)),
    attendance: async sessionIds => sessionIds.length ? must(await sb.from('attendance').select('*').in('session_id', sessionIds)) : [],
    markAttendance: async (sessionId, personId, present) => must(await sb.rpc('mark_attendance', {p_session: sessionId, p_person: personId, p_present: present})),
    reviewDeliverable: async (id, status, comment) => must(await sb.rpc('review_deliverable', {p_id: id, p_status: status, p_comment: comment})),
    completion: async (cohortId, personId) => (must(await sb.rpc('completion_status', {p_cohort: cohortId, p_person: personId})) || [])[0],
    issueCertificate: async (cohortId, personId, name) => must(await sb.rpc('issue_certificate', {p_cohort: cohortId, p_person: personId, p_name: name})),
    cohortCertificates: async cohortId => must(await sb.from('certificates').select('*').eq('cohort_id', cohortId)),
    sharedChecks: async personIds => personIds.length ? must(await sb.from('check_results').select('*').in('person_id', personIds)) : [],
    invite: async (cohortId, people) => {
      const r = await fetch('/api/invite', {method: 'POST', headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + session?.access_token}, body: JSON.stringify({cohortId, people})});
      const body = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(body.error || 'Invitation failed');
      return body.results;
    },
  };
}

export const db = sb ? makeSupabase() : makeDemo();
