// The two formats, the roles they serve and the half-day agenda (curriculum draft, 13 December 2026).
export const FORMATS = {
  workshop: {
    id: 'workshop', name: 'Half-day executive workshop', length: '3.5 hours live, one sitting',
    who: 'CEO, board members, general counsel and the executive committee (8 to 20 people).',
    delivery: 'Live video session with breakout rooms and a shared workbook, plus 20 minutes of pre-work on the platform.',
    leave: 'A shared risk vocabulary, a first list of priority uses and a 90-day action list.',
    modules: ['m1', 'm2', 'm4'],
  },
  cohort: {
    id: 'cohort', name: 'Six-week cohort', length: 'About 1.5 hours of pre-work and a 2.5-hour live session each week, about 24 hours in all',
    who: 'Cross-functional leaders from legal, risk, security, HR, technology, operations and business units (12 to 25 people).',
    delivery: 'Pre-work, case studies and templates on the platform; live video sessions for discussion and labs.',
    leave: 'Six working documents, from a portfolio matrix to a 12-month board roadmap.',
    modules: ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'],
  },
};

export const WORKSHOP_AGENDA = [
  ['0:00–0:15', 'Opening', 'Goals, disclaimer, anonymous poll of self-assessment results, the postponed decisions read aloud'],
  ['0:15–0:50', 'Where AI earns its keep', 'Value, cost and risk of AI uses; why pilots stall; funding by stage gates'],
  ['0:50–1:30', 'The rules that apply to you', 'A dated map of the laws and supervisors relevant to the team\'s sector and markets; what to ask counsel'],
  ['1:30–1:40', 'Break', ''],
  ['1:40–2:30', 'Case lab: Kestrel Mutual', 'Breakout groups sort six proposed AI uses into risk tiers and pick two to fund; groups compare answers'],
  ['2:30–3:05', 'Governing day to day', 'Who decides, how use cases come in, what the board should see each quarter'],
  ['3:05–3:30', 'Your 90-day action list', 'Each leader commits to one action with an owner and date; close and next steps'],
];

export const WEEKLY_RHYTHM = [
  ['Monday', 'The week\'s module opens: a 15-minute video lesson, a short reading and the case study (about 75 to 90 minutes).'],
  ['Wednesday', 'A three-question check and one discussion point on the case.'],
  ['Thursday', '2.5-hour live session: teaching, case lab, applying it to your organisation, wrap-up.'],
  ['Following Wednesday', 'Your team\'s draft deliverable is due, in your own organisation\'s files, for faculty comment.'],
];

// Role picker: each role sees its recommended format and modules.
export const ROLES = [
  {id: 'board', name: 'Board member', format: 'workshop', modules: ['m1', 'm2', 'm6'], why: 'Oversight of AI value and risk, and what to expect in a quarterly board report.'},
  {id: 'ceo', name: 'CEO or executive committee', format: 'workshop', modules: ['m1', 'm4', 'm6'], why: 'Choosing and funding AI uses, and setting up the routine that governs them.'},
  {id: 'counsel', name: 'General counsel', format: 'cohort', modules: ['m2', 'm3', 'm4'], why: 'The dated law map, risk tiers, and the questions and documents that land on your desk.'},
  {id: 'risk', name: 'Risk, compliance or security leader', format: 'cohort', modules: ['m2', 'm3', 'm4'], why: 'Turning frameworks into a working intake, vendor review and incident routine.'},
  {id: 'hr', name: 'HR or people leader', format: 'cohort', modules: ['m5', 'm2', 'm4'], why: 'Adoption, role redesign and the employment uses that risk-based laws treat most strictly.'},
  {id: 'bu', name: 'Business-unit head', format: 'cohort', modules: ['m1', 'm5', 'm4'], why: 'Getting funded uses into production and getting your teams to use them.'},
];
