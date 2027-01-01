export interface WaitlistInput {
  email: string;
}

export interface WaitlistErrors {
  email?: string;
}

// Waitlist policy excludes consumer webmail domains in favor of company addresses.
const FREE = new Set(['yahoo.com', 'gmail.com', 'outlook.com', 'hotmail.com', 'live.com']);
const PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const check = (_field: keyof WaitlistInput, raw: string): string | undefined => {
  const value = raw.trim();

  if (!value) return 'Enter your company email.';
  if (value.length > 254 || !PATTERN.test(value)) {
    return "That address doesn't parse. Use a name@domain.tld address.";
  }

  const domain = value.slice(value.lastIndexOf('@') + 1).toLowerCase();
  if (FREE.has(domain)) {
    return 'Please enter a valid work email address.';
  }

  return undefined;
};

const validate = (input: WaitlistInput): WaitlistErrors => ({
  email: check('email', input.email),
});

/**
 * Shared waitlist field validator imported by both the footer form and
 * `POST /api/waitlist` so client and server enforce identical rules and copy.
 */
export const waitlist = { check, validate };
