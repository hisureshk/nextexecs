// The six modules, in NextExecs' own words. One module per cohort week; the half-day workshop
// draws on Modules 1, 2 and 4. Source: the NextExecs curriculum (draft of 13 December 2026).
//
// Rules the content check enforces (scripts/check-content.mjs):
//  - a module with law: true needs lawAsOf, nextReview and at least one primary or reputable source;
//  - no percentages or statistics outside fictional cases unless the module lists a source for them;
//  - no certification, accreditation or endorsement wording outside the fixed disclaimers.
//
// Lesson bodies are trusted HTML written by faculty (never user input).
import {LAW_AS_OF} from './legal.js';

const EU_AI_ACT = {label: 'Orrick: EU AI Act update, Digital Omnibus finalises compliance changes (July 2026)', url: 'https://www.orrick.com/en/Insights/2026/07/EU-AI-Act-Update-Digital-Omnibus-Finalizes-8-Compliance-Changes'};
const COLORADO = {label: 'Arnold & Porter: Colorado narrows its AI law, but the FTC says that\'s not enough (July 2026)', url: 'https://www.arnoldporter.com/en/perspectives/advisories/2026/07/colorado-narrows-its-ai-law-but-the-ftc-says-thats-not-enough'};
const EU_TEXT = {label: 'Regulation (EU) 2024/1689 (AI Act), official text on EUR-Lex', url: 'https://eur-lex.europa.eu/eli/reg/2024/1689/oj'};
const NIST_RMF = {label: 'NIST AI Risk Management Framework (AI RMF 1.0)', url: 'https://www.nist.gov/itl/ai-risk-management-framework'};
const ISO_42001 = {label: 'ISO/IEC 42001 catalogue page (buy the standard here; NextExecs does not reproduce it)', url: 'https://www.iso.org/standard/81230.html'};

export const MODULES = [
  {
    id: 'm1', week: 1, slug: 'ai-strategy-portfolio-economics',
    title: 'AI Strategy & Portfolio Economics',
    session: 'Where AI earns its keep',
    summary: 'Pick and fund AI uses by value, cost and risk, and stop the ones that are not working.',
    outcomes: [
      'Score a portfolio of AI ideas on value, total cost and data readiness.',
      'Set stage gates with measurable exit criteria.',
      'Explain the cost drivers of building, buying or adapting an AI capability.',
    ],
    caseId: 'kestrel',
    deliverable: {
      title: 'AI opportunity and funding matrix',
      detail: 'For your own organisation, with a stage gate for each funded use.',
      sections: ['Use case and owner', 'Value: what changes and how you will measure it in 12 months', 'Total cost over the life of the use (build or buy, data, people, run costs, oversight)', 'Data readiness', 'Risk tier (from Module 2, once you have it)', 'Decision: fund, hold or stop', 'Stage gate: the exit test and its date'],
    },
    live: ['Teaching (30 min): the cost of an AI use over its life, not just licences; why pilots linger; what a kill gate looks like.', 'Case lab (75 min): teams score Kestrel\'s 12 pilots, cut to three, and write a 90-day exit test for each.', 'Your organisation (30 min): each team lists its own live and proposed AI uses.', 'Wrap-up (15 min).'],
    lessons: [
      {id: 'm1-video', kind: 'video', title: 'Portfolio economics of AI', minutes: 15, body: `
<p>Most organisations do not lack AI ideas. They lack a way to choose between them, fund the few that matter and stop the rest. This lesson treats AI uses as a portfolio: a set of bets, each with a value case, a cost over its whole life and a risk that changes how fast it can move.</p>
<h3>Three questions for every use</h3>
<ul><li><b>Value:</b> what decision, task or customer outcome changes, and how will you know within a year?</li><li><b>Total cost:</b> licences are the visible part. Data preparation, integration, human review, monitoring, retraining and the time of the people who own it usually cost more.</li><li><b>Readiness:</b> is the data available, lawful to use and good enough? Is there an owner with authority to change the process?</li></ul>
<h3>Why pilots linger</h3>
<p>A pilot with no exit test never fails; it just stays a pilot. Teams keep it alive because stopping feels like admitting a mistake, and because nobody agreed in advance what "good enough" would mean.</p>` },
      {id: 'm1-reading', kind: 'reading', title: 'Stage-gate funding', minutes: 20, body: `
<p>Stage-gate funding releases money in tranches, each tied to evidence. It is how many organisations already fund product development, and it suits AI uses whose value is uncertain at the start.</p>
<h3>A simple gate structure</h3>
<ol><li><b>Explore:</b> a small budget to test whether the data and the process can support the use at all.</li><li><b>Prove:</b> a time-boxed pilot with a written exit test: the measure, the threshold and the date.</li><li><b>Scale:</b> production funding only when the exit test is met and the risk review for its tier is complete.</li></ol>
<h3>Writing a good exit test</h3>
<p>An exit test names one measure the sponsor already trusts, a threshold agreed before the pilot starts, and a date. "Users like it" is not an exit test. "Claims handlers resolve the target case type faster than today's baseline, measured over four weeks, by 31 March" is.</p>
<h3>Build, buy or adapt</h3>
<p>Buying is faster but ties you to a vendor's roadmap and terms. Building gives control but brings the full cost of running and maintaining a system. Adapting a vendor model with your own data sits between the two. The right answer differs by use; the portfolio matrix records why each choice was made.</p>` },
    ],
    check: [
      {q: 'Which of these is a usable exit test for an AI pilot?', options: ['Staff say the tool is helpful', 'A named measure, a threshold agreed in advance and a date', 'The vendor confirms the model is accurate', 'The pilot has run for six months'], answer: 1, why: 'An exit test is decided before the pilot starts: what is measured, what counts as success, and by when.'},
      {q: 'Which cost is most often left out of an AI business case?', options: ['The licence fee', 'Ongoing human review and monitoring', 'The pilot budget', 'The vendor\'s implementation fee'], answer: 1, why: 'Licences and implementation fees are quoted; the people and processes that keep a use safe and useful over its life usually are not.'},
      {q: 'What is stage-gate funding for?', options: ['Spending the whole budget up front to move quickly', 'Releasing money in tranches as evidence arrives', 'Avoiding risk reviews', 'Funding every idea a little'], answer: 1, why: 'Each gate releases the next tranche only when the agreed evidence is in.'},
    ],
    owner: 'Suresh', lawAsOf: null, nextReview: '2027-06-30', law: false, sources: [],
  },
  {
    id: 'm2', week: 2, slug: 'global-ai-regulation-legal-risk',
    title: 'Global AI Regulations & Legal Risk',
    session: 'The rules that apply to you',
    summary: 'Build a proportionate way to sort AI uses into risk tiers, and learn which legal questions to take to counsel.',
    outcomes: [
      'Read a dated map of the laws relevant to your sector and markets.',
      'Sort AI uses into tiers by the harm they could cause.',
      'Frame precise questions for your own counsel.',
    ],
    caseId: 'saltmarsh',
    deliverable: {
      title: 'Risk-tiering method',
      detail: 'Criteria, examples and the escalation route, plus a list of questions for your counsel.',
      sections: ['Tier definitions in your own words', 'Criteria that move a use up a tier (who is affected, what decision, how reversible)', 'Worked examples from your Module 1 list', 'Who decides the tier, and the escalation route', 'Open questions for counsel, by jurisdiction'],
    },
    live: ['Teaching (30 min): risk tiers, who is a provider and who is a deployer, what "high-risk" usually means in practice.', 'Case lab (75 min): regulatory red-team. One group argues each Saltmarsh system is low-risk, another argues it is high-risk; the room settles a tier and lists open questions for counsel.', 'Your organisation (30 min): teams tier their Module 1 list.', 'Wrap-up (15 min).'],
    lessons: [
      {id: 'm2-video', kind: 'video', title: 'How AI laws classify risk', minutes: 15, body: `
<p>Most AI laws do not regulate "AI" as a whole. They regulate particular uses, sorted by the harm those uses could cause to people, and they place duties on whoever builds a system (the provider) and whoever puts it to work (the deployer). Knowing which role you play for each system is the first question to settle.</p>
<h3>Thinking in tiers</h3>
<ul><li><b>Prohibited:</b> a short list of practices some laws ban outright.</li><li><b>High-risk:</b> uses that can affect people's access to jobs, credit, health care, education, essential services or legal rights. These carry the heaviest duties.</li><li><b>Transparency duties:</b> for example, telling people they are dealing with an AI system or that content was generated.</li><li><b>Everything else:</b> covered by general law such as privacy, consumer protection, discrimination and sector rules.</li></ul>
<p>Your own tiers do not have to copy any one law. They need to be proportionate, explainable and mapped to the laws that apply where you operate.</p>` },
      {id: 'm2-lawmap', kind: 'reading', title: 'The dated law map', minutes: 25, body: `
<p class="law-note">Law as of 13 December 2026. Re-checked before each cohort.</p>
<h3>European Union</h3>
<p>The EU AI Act (Regulation (EU) 2024/1689) sorts AI systems by risk. After the 2026 Digital Omnibus changes, obligations for high-risk systems listed in Annex III apply from 2 December 2027, and for high-risk systems covered by Annex I product legislation from 2 August 2028. See the sources below for the detail and the official text.</p>
<h3>United States: Colorado</h3>
<p>Colorado replaced its 2024 AI Act with a narrower law, SB 26-189, which takes effect on 1 January 2027. Other states and federal agencies apply existing consumer-protection, civil-rights and sector rules to AI uses.</p>
<h3>Privacy law and sector supervisors</h3>
<p>Privacy law (for example the GDPR in the EU and the CCPA/CPRA in California) and sector supervisors in financial services, health care and employment apply to AI uses whatever the AI-specific rules say. Your counsel should confirm which apply to you, from the official texts and with dates.</p>
<h3>What to ask counsel</h3>
<ul><li>For each system: are we the provider, the deployer, or both?</li><li>Which jurisdictions' rules apply, given where the people affected are?</li><li>Which of our uses could fall into a high-risk category, and from what date?</li><li>What records would we need to show a supervisor?</li></ul>` },
    ],
    check: [
      {q: 'Under risk-based AI laws, what is a "deployer"?', options: ['The company that trained the model', 'An organisation that puts an AI system to use under its own authority', 'The cloud provider hosting the model', 'A regulator'], answer: 1, why: 'Providers build or place systems on the market; deployers use them. Many organisations are both, for different systems.'},
      {q: 'Why does the law map carry a "law as of" date?', options: ['For decoration', 'Because AI rules and their application dates keep changing, so every statement must be dated and re-checked', 'Because the law never changes', 'To make the page look official'], answer: 1, why: 'Dates and duties have already moved more than once; a dated statement tells the reader how current it is.'},
      {q: 'Which uses are most likely to fall into a high-risk tier?', options: ['Drafting internal meeting notes', 'Screening job applicants', 'Suggesting email subject lines', 'Translating marketing copy'], answer: 1, why: 'Uses that affect access to jobs, credit, health care or similar rights are the ones risk-based laws treat most strictly.'},
    ],
    owner: 'Suresh with guest counsel', lawAsOf: LAW_AS_OF, nextReview: '2027-03-13', law: true,
    sources: [EU_AI_ACT, EU_TEXT, COLORADO],
  },
  {
    id: 'm3', week: 3, slug: 'ai-standards-frameworks',
    title: 'AI Standards & Frameworks',
    session: 'Using public frameworks well',
    summary: 'Learn how AI management-system standards and risk frameworks are built, and find the gaps between them and how your organisation works today.',
    outcomes: [
      'Explain the structure of the NIST AI Risk Management Framework (Govern, Map, Measure, Manage) and of management-system standards such as ISO/IEC 42001.',
      'Tell the difference between aligning to a standard and being certified by an accredited certification body.',
      'List your own gaps.',
    ],
    caseId: 'quillon',
    deliverable: {
      title: 'Framework alignment gap list',
      detail: 'Current practice, gap, owner and target date, grouped by the four NIST AI RMF functions.',
      sections: ['Govern: current practice, gap, owner, date', 'Map: current practice, gap, owner, date', 'Measure: current practice, gap, owner, date', 'Manage: current practice, gap, owner, date', 'The three gaps a customer\'s procurement team would ask about first'],
    },
    live: ['Teaching (30 min): what a management system is; the four NIST AI RMF functions; how certification works and who does it.', 'Case lab (75 min): teams sort Quillon\'s existing practices under the four NIST functions, then name the three biggest gaps a customer\'s procurement team would ask about.', 'Your organisation (30 min): the same exercise on your own practices.', 'Wrap-up (15 min).'],
    lessons: [
      {id: 'm3-video', kind: 'video', title: 'Frameworks in plain words', minutes: 15, body: `
<p>A framework tells you what good practice covers. A management-system standard tells you how an organisation runs that practice as a routine: policies, roles, objectives, records, internal review and improvement. Neither tells you which AI uses to fund.</p>
<h3>The NIST AI Risk Management Framework</h3>
<p>The NIST AI RMF is free to read and organises AI risk work into four functions:</p>
<ul><li><b>Govern:</b> the culture, roles, policies and accountability that everything else depends on.</li><li><b>Map:</b> understanding the context of each AI use, who it affects and what could go wrong.</li><li><b>Measure:</b> assessing and tracking those risks with suitable methods.</li><li><b>Manage:</b> acting on them: prioritising, responding and recovering.</li></ul>
<h3>Management-system standards</h3>
<p>ISO/IEC 42001 is a management-system standard for AI. It is a paid document: faculty hold licensed copies, and you can buy it from ISO or your national standards body. We describe its approach, not its text.</p>` },
      {id: 'm3-reading', kind: 'reading', title: 'Aligned is not certified', minutes: 15, body: `
<p>"Aligned with" means you have compared your practices to a framework and can show how they match. Anyone can say it, so customers will ask for evidence.</p>
<p>"Certified to" a standard means an independent certification body, itself accredited to audit against that standard, has audited your management system and issued a certificate. It takes preparation, an audit and ongoing surveillance audits.</p>
<h3>Saying it truthfully</h3>
<ul><li>Say what you have done ("we have mapped our practices to the NIST AI RMF functions") rather than what it implies.</li><li>Keep the evidence: policies, records, decisions, review minutes.</li><li>Never imply a certification you do not hold. Completing this programme does not certify you or your organisation.</li></ul>` },
    ],
    check: [
      {q: 'What are the four functions of the NIST AI RMF?', options: ['Plan, Do, Check, Act', 'Govern, Map, Measure, Manage', 'Identify, Protect, Detect, Respond', 'Assess, Approve, Audit, Archive'], answer: 1, why: 'The AI RMF uses Govern, Map, Measure and Manage.'},
      {q: 'Who can certify an organisation to a management-system standard?', options: ['Any consultant', 'The organisation itself', 'An independent certification body accredited to audit against that standard', 'A training provider'], answer: 2, why: 'Certification needs an independent, accredited certification body. Training and self-assessment are not certification.'},
      {q: 'You have mapped your practices to a framework but had no audit. A customer asks about certification. What is a truthful answer?', options: ['Being aligned is the same as certification', 'We have mapped our practices to the framework and can share the evidence; we are not certified', 'We completed a course, so yes', 'Certification does not matter'], answer: 1, why: 'Describe what you have actually done, and keep the evidence ready.'},
    ],
    owner: 'Suresh with guest governance expert', lawAsOf: LAW_AS_OF, nextReview: '2027-03-13', law: true,
    sources: [NIST_RMF, ISO_42001],
  },
  {
    id: 'm4', week: 4, slug: 'governance-compliance-operations',
    title: 'Governance & Compliance Operations',
    session: 'Running governance day to day',
    summary: 'Design the committee, intake route and vendor review that make governance routine rather than a bottleneck, then test them in an incident drill.',
    outcomes: [
      'Set a governance committee\'s membership, decision rights and meeting rhythm.',
      'Design an intake route that sends low-risk uses through quickly.',
      'Review an AI vendor, and run a first-hour incident response.',
    ],
    caseId: 'larkspur',
    deliverable: {
      title: 'Governance charter, acceptable-use policy and vendor review checklist',
      detail: 'Drafted for your counsel to review.',
      sections: ['Charter: purpose, members, decision rights, quorum, meeting rhythm, reporting to the board', 'Intake: how a use is proposed, tiered and approved, with a fast lane for low-risk uses', 'Acceptable-use policy: what staff may and may not do with AI tools and data', 'Vendor review: data use, training on your data, security, incident notice, exit terms', 'Incident: who can switch a system off, who speaks, what is recorded'],
    },
    live: ['Teaching (30 min): committee design, intake and tiering in practice, what to ask an AI vendor.', 'Case lab (75 min): incident tabletop on Larkspur\'s guest chatbot. Faculty release new facts every 15 minutes; teams decide who acts, what to switch off, what to say and what to record.', 'Your organisation (30 min): teams draft their own committee charter.', 'Wrap-up (15 min).'],
    lessons: [
      {id: 'm4-video', kind: 'video', title: 'Governance operating models', minutes: 15, body: `
<p>Governance fails in two ways: nobody owns the decision, or every decision queues behind one overloaded committee. A good operating model gives clear decision rights and a fast lane for the uses that do not need the full process.</p>
<h3>The parts</h3>
<ul><li><b>A committee</b> with named members from the business, legal, risk, security, HR and technology, and the authority to approve, pause or stop uses.</li><li><b>An intake route</b> that tiers each proposed use (Module 2) and sends it to the right level of review.</li><li><b>Policies</b> staff can follow: what tools are approved, what data may go into them, when a human must check the output.</li><li><b>Vendor review</b> before signature, not after launch.</li><li><b>An incident routine</b> that says who can switch a system off without waiting for a meeting.</li></ul>` },
      {id: 'm4-reading', kind: 'reading', title: 'Questions for an AI vendor', minutes: 15, body: `
<ul><li>Will our inputs or outputs be used to train your models? Can we turn that off in the contract?</li><li>Where is our data processed and stored, and for how long?</li><li>How will you tell us about incidents, model changes or new sub-processors, and how fast?</li><li>What testing have you done for accuracy, bias and misuse in a use like ours, and can we see it?</li><li>What happens to our data, and to the service, if we leave?</li><li>Who is liable when the system gives a customer wrong information?</li></ul>
<p>Record the answers in the vendor checklist, and take anything contractual to your counsel.</p>` },
    ],
    check: [
      {q: 'What is the main purpose of a fast lane in AI intake?', options: ['To skip governance entirely', 'To let low-risk uses through quickly so the committee can focus on higher-risk ones', 'To approve vendor contracts', 'To avoid writing policies'], answer: 1, why: 'Proportionate review keeps governance from becoming a bottleneck.'},
      {q: 'In an AI incident, which decision should be settled before it happens?', options: ['Who has authority to switch the system off', 'Which journalist to call', 'Which model to buy next', 'The marketing slogan'], answer: 0, why: 'In the first hour, waiting for a meeting to decide who can switch a system off makes the harm larger.'},
      {q: 'When should a vendor\'s AI terms be reviewed?', options: ['After launch, if something goes wrong', 'Before the contract is signed', 'Only at renewal', 'Never; the vendor is responsible'], answer: 1, why: 'Data use, incident notice and liability are much easier to agree before signature.'},
    ],
    owner: 'Suresh', lawAsOf: null, nextReview: '2027-06-30', law: false, sources: [],
  },
  {
    id: 'm5', week: 5, slug: 'change-management-workforce-adoption',
    title: 'Change Management & Workforce Adoption',
    session: 'Bringing people with you',
    summary: 'Plan how work, roles and incentives change so that AI tools are actually used, safely, beyond the first enthusiasts.',
    outcomes: [
      'Explain why managers resist.',
      'Write a change story that is honest about roles.',
      'Set up a champion network, and choose outcome measures instead of login counts.',
    ],
    caseId: 'cinder',
    deliverable: {
      title: '90-day adoption and champion plan',
      detail: 'Departments, champions, training, manager goals and outcome measures.',
      sections: ['Two pilot departments and why', 'Champions: who, how much time, what support', 'Training by role', 'Manager goals and incentives', 'Outcome measures (not logins) and how they will be reported', 'What you will tell staff about roles, in plain words'],
    },
    live: ['Teaching (30 min): what blocks adoption in the middle of the organisation; champions; measuring outcomes.', 'Case lab (75 min): teams rewrite Cinder Valley\'s announcement memo, then role-play a meeting with three sceptical department heads.', 'Your organisation (30 min): teams pick two pilot departments and their champions.', 'Wrap-up (15 min).'],
    lessons: [
      {id: 'm5-video', kind: 'video', title: 'Adoption and role redesign', minutes: 15, body: `
<p>Buying licences is not adoption. People use a new tool when it helps with work they are measured on, when their manager expects it, and when they believe it will not be used against them.</p>
<h3>Why the middle resists</h3>
<ul><li>Managers are measured on this quarter's output, and learning a new way of working costs time now.</li><li>Vague promises of "freed-up capacity" sound like job cuts.</li><li>Nobody has said what changes in each role, so people guess.</li></ul>
<h3>What helps</h3>
<ul><li>A change story that says honestly what will and will not change for each role.</li><li>Champions with protected time, in the teams that do the work.</li><li>Manager goals tied to outcomes the team already cares about.</li></ul>` },
      {id: 'm5-reading', kind: 'reading', title: 'Measuring outcomes, not logins', minutes: 10, body: `
<p>Logins tell you who opened a tool, not whether work got better or safer. Pick two or three measures the department already tracks (cycle time, quality checks passed, customer follow-ups avoided) and compare them with the period before. Add one safety measure, such as use of unapproved tools or incidents reported, so adoption does not grow at the cost of control.</p>` },
    ],
    check: [
      {q: 'Which is the best measure of adoption after 90 days?', options: ['Number of logins', 'Change in an outcome the department already tracks', 'Number of licences bought', 'Number of training videos watched'], answer: 1, why: 'Outcomes show whether work changed; activity counts do not.'},
      {q: 'Why do announcements about "freeing up capacity" often backfire?', options: ['They are too short', 'Staff read them as job cuts', 'They mention AI', 'They are sent by email'], answer: 1, why: 'Unclear statements about roles invite the worst reading. Say plainly what changes and what does not.'},
      {q: 'What does a champion network need most to work?', options: ['A logo', 'Protected time and support for champions in the teams doing the work', 'A large budget for prizes', 'A new intranet'], answer: 1, why: 'Champions who have no time for the role cannot help their colleagues.'},
    ],
    owner: 'Suresh', lawAsOf: null, nextReview: '2027-06-30', law: false, sources: [],
  },
  {
    id: 'm6', week: 6, slug: 'capstone-board-roadmap',
    title: 'Capstone & Board Roadmap',
    session: 'The board roadmap',
    summary: 'Combine the five drafts into one 12-month roadmap and defend it to a mock board.',
    outcomes: [
      'Sequence AI governance and adoption work over 12 months.',
      'Present AI risk and value in a form a board can oversee.',
      'Answer hard questions from directors.',
    ],
    caseId: null,
    deliverable: {
      title: '12-month board roadmap and quarterly board reporting pack',
      detail: 'Owned by your organisation.',
      sections: ['Quarter by quarter: what will be in place, and who owns it', 'Funded AI uses and their stage gates (Module 1)', 'Risk tiers and governance routine (Modules 2 to 4)', 'Adoption plan (Module 5)', 'One-page quarterly board report: value, risk, incidents, decisions needed'],
    },
    live: ['Teaching (20 min): what boards and audit committees need to see each quarter.', 'Mock board (100 min): each team presents for 10 minutes and takes 15 minutes of questions from a panel of faculty and, where possible, a guest director.', 'Reflection (20 min): what each leader will do in the next 30 days.', 'Close (10 min): completion and feedback.'],
    lessons: [
      {id: 'm6-video', kind: 'video', title: 'Reporting AI to the board', minutes: 15, body: `
<p>A board does not need the model details. It needs to know where AI creates value, what could go wrong, whether the routine for catching problems works, and which decisions are coming to it.</p>
<h3>A one-page quarterly report</h3>
<ul><li><b>Portfolio:</b> funded uses, their stage, and whether they met their exit tests.</li><li><b>Risk:</b> uses by tier, open issues and incidents, and what was done.</li><li><b>Readiness:</b> progress on the governance roadmap against plan.</li><li><b>Decisions:</b> what the board is asked to approve or note.</li></ul>` },
      {id: 'm6-assemble', kind: 'reading', title: 'Assembling your roadmap', minutes: 30, body: `
<p>Bring your five drafts together. Put the governance foundations (charter, intake, policy) in the first quarter, because funded uses in higher tiers depend on them. Sequence uses so that the first ones to scale are lower-risk and high-value, which builds trust in the routine. Give every line an owner and a date, and check the roadmap against your counsel's answers from Module 2.</p>` },
    ],
    check: [
      {q: 'What should come first in most 12-month AI roadmaps?', options: ['Scaling the highest-risk use', 'Governance foundations: charter, intake and policy', 'A new vendor contract', 'A press release'], answer: 1, why: 'Higher-tier uses depend on the routine being in place.'},
      {q: 'What does a board most need from a quarterly AI report?', options: ['Model architecture details', 'Value, risk, incidents and the decisions it must take', 'A list of every prompt used', 'Login statistics'], answer: 1, why: 'Directors oversee; they need the information that supports oversight and decisions.'},
      {q: 'Who owns the roadmap at the end of the programme?', options: ['NextExecs', 'The client organisation', 'The AI vendor', 'The regulator'], answer: 1, why: 'Client material stays with the client.'},
    ],
    owner: 'Suresh', lawAsOf: null, nextReview: '2027-06-30', law: false, sources: [],
  },
];

export const moduleById = id => MODULES.find(m => m.id === id);
export const moduleBySlug = slug => MODULES.find(m => m.slug === slug);
