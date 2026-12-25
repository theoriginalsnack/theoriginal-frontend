/** Generic summaries the backend puts above a list of field errors; the field messages say more. */
const GENERIC = /^(validation failed|invalid (input|request)|bad request)\.?$/i;

/**
 * What to show for a failed request: the backend's message, or, when it only says "Validation failed",
 * the field messages it sent with it ("validUntil must be in the future").
 */
export function apiMessage(message: string, fieldErrors: { field: string; message: string }[] = []): string {
  const details = [...new Set(fieldErrors.map((e) => e.message?.trim()).filter(Boolean))];
  if (details.length === 0) return message;
  const sentence = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`);
  const text = details.map(sentence).join(' ');
  return GENERIC.test(message.trim()) || !message.trim() ? text : `${sentence(message.trim())} ${text}`;
}
