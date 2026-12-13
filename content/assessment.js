// Readiness self-assessment (the path finder). Educational only: the result is the respondent's own
// answers grouped by theme, with discussion points and a suggested starting format. No score against
// other organisations. Answers stay in the browser: nothing is sent or stored in Release 1.
export const SCALE = ['Not started', 'Started', 'In place', 'Routine and reviewed'];

export const THEMES = [
  {module: 'm1', name: 'Strategy and portfolio', questions: [
    'We keep one list of our live and proposed AI uses, with an owner for each.',
    'Each funded AI use has a written exit test: a measure, a threshold and a date.',
    'Our AI business cases count the full cost over the life of the use, including human review and monitoring.',
  ], discuss: 'Which of your pilots would you stop today if you had to fund only three?'},
  {module: 'm2', name: 'Regulation and legal risk', questions: [
    'For each AI system we know whether we are the provider, the deployer or both.',
    'We sort AI uses into risk tiers using written criteria.',
    'Counsel has told us which AI-specific laws apply to us, with dates, in the markets where we operate.',
  ], discuss: 'Which of your AI uses affect people\'s access to jobs, credit, health care or essential services?'},
  {module: 'm3', name: 'Standards and frameworks', questions: [
    'We have compared our practices with a public framework such as the NIST AI RMF.',
    'We can show evidence (policies, records, decisions) for what we tell customers about AI governance.',
    'Leaders can explain the difference between aligning to a standard and being certified to it.',
  ], discuss: 'If a large customer sent an AI governance questionnaire tomorrow, which answers could you not evidence?'},
  {module: 'm4', name: 'Governance operations', questions: [
    'A named group has authority to approve, pause or stop AI uses.',
    'New AI uses come through an intake route, with a faster path for low-risk ones.',
    'We know who can switch an AI system off in an incident without waiting for a meeting.',
  ], discuss: 'Who in your organisation would switch off a misbehaving customer-facing AI system tonight?'},
  {module: 'm5', name: 'Change and adoption', questions: [
    'Staff know which AI tools are approved and what data they may put into them.',
    'We have told staff plainly how AI will and will not change their roles.',
    'We measure AI adoption by outcomes, not by logins or licences.',
  ], discuss: 'What do your managers believe AI means for their teams\' jobs, and who told them?'},
  {module: 'm6', name: 'Board oversight', questions: [
    'The board receives a regular report on AI value, risk and incidents.',
    'The board has agreed which AI decisions come to it.',
    'We have a 12-month plan for AI governance and adoption with owners and dates.',
  ], discuss: 'What is the one AI decision this leadership team keeps postponing?'},
];

// Average of a theme's answers (0 to 3), or null when not all answered.
export function themeLevel(theme, answers, ti) {
  const vals = theme.questions.map((_, qi) => answers[`${ti}.${qi}`]);
  if (vals.some(v => v === undefined)) return null;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

// Recommends a format and up to three starting modules: the least developed themes first.
export function recommend(answers) {
  const levels = THEMES.map((t, i) => ({module: t.module, name: t.name, level: themeLevel(t, answers, i)}));
  if (levels.some(l => l.level === null)) return null;
  const sorted = [...levels].sort((a, b) => a.level - b.level);
  const low = levels.filter(l => l.level < 1.5).length;
  return {
    levels,
    format: low >= 3 ? 'cohort' : 'workshop',
    modules: sorted.slice(0, 3).map(l => l.module),
  };
}
