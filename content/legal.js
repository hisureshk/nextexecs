// Fixed wording from the business plan's legal review. Pages use these strings as they are,
// so the claims check (scripts/check-content.mjs) can tell approved disclaimers from new copy.
// Change them only with counsel's agreement.

export const LAW_AS_OF = '2026-12-13';

export const DISCLAIMER_EDUCATION =
  'This programme is educational. It is not legal, compliance or financial advice. Confirm decisions with your own counsel.';

export const DISCLAIMER_NO_CERTIFICATION =
  'NextExecs is not a certification body and is not affiliated with ISO, IEC, NIST or any regulator. Frameworks are taught in our own words; no clauses, control lists or tables from paid standards are reproduced.';

export const DISCLAIMER_FICTIONAL =
  'Every case organisation, person and figure is invented. Any resemblance to a real organisation is unintended.';

export const DISCLAIMER_ASSESSMENT =
  'This self-assessment is educational. It is not legal or compliance advice, not a certification or audit, and not a comparison with other organisations. NextExecs has no affiliation with any standards body.';

export const DISCLAIMER_CERTIFICATE =
  'This certificate records attendance and completion of programme work. It does not certify competence or compliance, and it is not an accredited qualification or professional credit.';

export const DISCLAIMER_CLIENT_FILES =
  'Draft your deliverables in your own organisation\'s files. NextExecs holds blank templates only; paste a link here, never the document.';

export const PREVIEW_BANNER =
  'Private preview. Not for distribution: content and legal pages are awaiting legal review.';

export const ALL_DISCLAIMERS = [
  DISCLAIMER_EDUCATION, DISCLAIMER_NO_CERTIFICATION, DISCLAIMER_FICTIONAL, DISCLAIMER_ASSESSMENT,
  DISCLAIMER_CERTIFICATE, DISCLAIMER_CLIENT_FILES, PREVIEW_BANNER,
];

// Certificate wording (curriculum draft). {name}, {programme} and {dates} are filled in on issue.
export const CERTIFICATE_TEXT = {
  cohort: '{name} completed the NextExecs AI Strategy and Governance Cohort, six weeks, {dates}.',
  workshop: '{name} completed the NextExecs AI Strategy and Governance Workshop, {dates}.',
};
