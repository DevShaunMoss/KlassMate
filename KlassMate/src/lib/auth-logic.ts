import type { EducationLevelCode } from '@/lib/database.types';
export function normalizeUsername(input: string): string { return input.trim().toLowerCase(); }
export function validateUsername(input: string): string | null {
 return /^[a-z][a-z0-9_]{2,23}$/.test(normalizeUsername(input)) ? null : 'Use 3–24 characters: letters, numbers, or underscores. Start with a letter.';
}
export function normalizeEmail(input: string): string { return input.trim().toLowerCase(); }
export function validateEmail(input: string): string | null {
 return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(input)) ? null : 'Enter a valid email address.';
}
export function validatePasswordPair(password: string, confirmation: string): string | null {
 if (password.length < 8) return 'Use a password with at least 8 characters.';
 if (password !== confirmation) return 'The passwords do not match.';
 return null;
}
export function registrationLevelAllowed(selected: EducationLevelCode, available: EducationLevelCode[]): boolean {
 return available.includes(selected);
}
export type EmailPasswordRequest = { email: string; password: string };
export function createEmailPasswordRequest(email: string, password: string): EmailPasswordRequest {
 return { email: normalizeEmail(email), password };
}
export type RegistrationRequest = {
 email: string;
 password: string;
 options: { data: { username: string; education_level_code: EducationLevelCode } };
};
export function createRegistrationRequest(input: {
 email: string; password: string; username: string; educationLevelCode: EducationLevelCode;
}): RegistrationRequest {
 return {
  email: normalizeEmail(input.email),
  password: input.password,
  options: { data: { username: normalizeUsername(input.username), education_level_code: input.educationLevelCode } },
 };
}
export function safeAuthError(): string { return 'We could not sign you in with those details. Check them and try again.'; }
export function safeRegistrationError(): string { return 'We could not create the account. Check your email and username, then try again.'; }

type ErrorFields = { message?: unknown; details?: unknown; code?: unknown; status?: unknown };
export type RegistrationFailure = {
 message: string;
 diagnostic: { category: string; code?: string; status?: number };
};

/** Return only allowlisted explanations and non-sensitive diagnostics from an Auth error. */
export function registrationFailure(error: unknown): RegistrationFailure {
 const fields = typeof error === 'object' && error !== null ? error as ErrorFields : {};
 const sources = [fields.message, fields.details]
  .filter((value): value is string => typeof value === 'string')
  .map((value) => value.toLowerCase());
 const code = typeof fields.code === 'string' && /^[a-z0-9_.-]{1,64}$/i.test(fields.code)
  ? fields.code
  : undefined;
 const status = typeof fields.status === 'number' && Number.isInteger(fields.status) && fields.status >= 100 && fields.status <= 599
  ? fields.status
  : undefined;
 let category = 'unknown';
 let message = safeRegistrationError();
 const has = (pattern: RegExp) => sources.some((source) => pattern.test(source));

 if (code === 'email_exists' || code === 'user_already_exists' || code === '23505'
   || has(/already registered|email already exists|duplicate key value violates unique constraint/)) {
  category = 'account_conflict';
  message = 'An account may already use this email or username. Check your details or sign in.';
 } else if (code === 'weak_password' || has(/password should be at least \d+ characters|password is too weak/)) {
  category = 'weak_password';
  message = 'Choose a stronger password and try again.';
 } else if (code === 'over_email_send_rate_limit' || has(/email.*rate limit|too many.*email/)) {
  category = 'email_rate_limit';
  message = 'Too many confirmation emails were requested. Wait a little while and try again.';
 } else if (code === 'signup_disabled' || has(/email provider is disabled|signups? (are )?disabled/)) {
  category = 'signup_unavailable';
  message = 'Account registration is unavailable right now. Please contact support.';
 } else if (has(/email (address )?is invalid|invalid email address/)) {
  category = 'invalid_email';
  message = 'Enter a valid email address.';
 } else if (has(/a valid learner username is required/)) {
  category = 'invalid_username';
  message = 'Choose a username with 3–24 letters, numbers, or underscores, starting with a letter.';
 } else if (code === '23503' || has(/selected grade or form does not have published content/)) {
  category = 'level_unavailable';
  message = 'That grade or form is no longer available for registration. Choose an available option.';
 }

 return {
  message,
  diagnostic: {
   category,
   ...(code ? { code } : {}),
   ...(status ? { status } : {}),
  },
 };
}
