export type LoginFormMode = 'sign-in' | 'sign-up' | 'forgot';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * The first thing wrong with the sign-in / sign-up / reset form, in the order the fields appear
 * (name, email, password), and the id of the field to put the cursor in.
 */
export function loginProblem(mode: LoginFormMode, v: { name: string; email: string; password: string }): { field: string; message: string } | null {
  if (mode === 'sign-up' && v.name.trim().length < 2) return { field: 'login-name', message: 'Please tell us your name.' };
  if (!EMAIL_RE.test(v.email.trim().toLowerCase())) return { field: 'login-email', message: 'Please enter a valid email address.' };
  if (mode === 'sign-up' && v.password.length < 10) return { field: 'login-password', message: 'Use at least 10 characters for your password.' };
  if (mode === 'sign-in' && !v.password) return { field: 'login-password', message: 'Please enter your password.' };
  return null;
}
