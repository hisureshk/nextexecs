// Work-email rule. NextExecs sells to companies, so participants are invited with their work
// address. During testing, ALLOW_PUBLIC_EMAILS=1 also lets personal addresses (Gmail, Yahoo and
// the like) be invited and sign in. Leave it unset for launch.
//
// The server enforces the rule on invitations (api/invite.js); the sign-in page only explains it.
// Accounts are created only by invitation, so a blocked address can never get in on its own.
export const PUBLIC_EMAIL_DOMAINS = [
  'gmail.com', 'googlemail.com',
  'yahoo.com', 'yahoo.co.uk', 'yahoo.co.in', 'yahoo.ca', 'yahoo.com.au', 'ymail.com', 'rocketmail.com',
  'outlook.com', 'hotmail.com', 'hotmail.co.uk', 'live.com', 'msn.com',
  'icloud.com', 'me.com', 'mac.com',
  'aol.com', 'proton.me', 'protonmail.com', 'pm.me',
  'gmx.com', 'gmx.net', 'mail.com', 'yandex.com', 'zoho.com', 'rediffmail.com', 'fastmail.com', 'hey.com',
];

export const isPublicEmail = email => {
  const domain = String(email || '').trim().toLowerCase().split('@').pop();
  return PUBLIC_EMAIL_DOMAINS.includes(domain);
};

export const allowPublicEmails = (flag) => flag === true || flag === '1' || flag === 'true';

export const WORK_EMAIL_MESSAGE = 'Use a work email address. Personal addresses such as Gmail or Yahoo are accepted only while the platform is in testing.';
