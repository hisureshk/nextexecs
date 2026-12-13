// Five original case studies (briefs). All organisations, people and figures are fictional.
// Full four-page cases with exhibits are an open item in the curriculum; faculty replace these
// briefs as they are written.
export const CASES = [
  {
    id: 'kestrel', module: 'm1', name: 'Kestrel Mutual Insurance', sector: 'Insurance',
    setting: 'A regional property and casualty insurer with 2,400 staff. Over 18 months, business units have started 12 AI pilots, from claims-photo triage to a broker email assistant. None has reached full production, and the CFO wants the budget cut by half.',
    dilemma: 'Which three pilots to fund to production, which to stop, and how to stop the next wave from stalling the same way.',
    questions: ['Which pilots create value the insurer can measure in a year?', 'Which carry risks that make them slower and costlier than they look?', 'What exit test would you set for each funded pilot?'],
  },
  {
    id: 'saltmarsh', module: 'm2', name: 'Saltmarsh Health', sector: 'Health care',
    setting: 'A US healthcare services group with clinics in three states and a small clinic network in Ireland. It uses a vendor triage tool that suggests appointment urgency, an AI screening tool for job applicants, and a note-drafting assistant for clinicians.',
    dilemma: 'The board asks, "Are we exposed?" The general counsel has two weeks to give a first answer.',
    questions: ['Which systems could fall into a high-risk category, and in which jurisdiction?', 'Is Saltmarsh the provider or the deployer of each?', 'What should the team ask outside counsel, and what can it settle itself?'],
  },
  {
    id: 'quillon', module: 'm3', name: 'Quillon Software', sector: 'Technology',
    setting: 'A 600-person business-software company that has added AI features to its product. Three large customers\' procurement teams now send questionnaires asking how it governs AI, and one asks whether it plans to certify to ISO/IEC 42001.',
    dilemma: 'The CEO wants to answer "yes, we\'re aligned" by next quarter. The CISO says the company cannot yet show evidence for half the answers.',
    questions: ['What does "aligned" honestly mean, and what would certification involve?', 'Which gaps matter most to customers?', 'What can Quillon say truthfully today?'],
  },
  {
    id: 'larkspur', module: 'm4', name: 'Larkspur Hotels', sector: 'Hospitality',
    setting: 'A group of 40 hotels that launched a guest-messaging chatbot built on a vendor\'s AI model. Marketing ran the launch; there is no AI committee.',
    dilemma: 'The chatbot has been telling guests about a 48-hour free cancellation policy that Larkspur does not offer. Guests are demanding refunds and a travel journalist has emailed for comment.',
    questions: ['Who has authority to switch the chatbot off?', 'What is owed to the affected guests?', 'What would a governance routine have caught, and what should the vendor contract have said?'],
  },
  {
    id: 'cinder', module: 'm5', name: 'Cinder Valley Bank', sector: 'Financial services',
    setting: 'A community bank with 1,100 staff that bought an AI assistant licence for every employee six months ago. Usage has stalled at a small group of enthusiasts, while some staff use personal AI tools on customer documents.',
    dilemma: 'The COO\'s draft announcement says the tool will "free up capacity", which staff read as job cuts. Department heads are quietly discouraging use.',
    questions: ['Why are managers resisting?', 'What should the announcement say instead?', 'How would you measure success in 90 days without counting logins?'],
  },
];
export const caseById = id => CASES.find(c => c.id === id);
