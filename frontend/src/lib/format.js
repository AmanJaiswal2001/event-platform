// Event dates are stored as UTC midnight, so they are always shown in UTC
// to avoid showing the previous/next day in other time zones.

export function formatEventDate(date, opts = {}) {
  if (!date) return '';
  return new Date(date).toLocaleDateString('en-IN', {
    weekday: opts.short ? undefined : 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** "14:30" -> "2:30 PM" */
export function formatTime(hhmm) {
  if (!hhmm) return '';
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function formatDateTime(date) {
  if (!date) return '';
  return new Date(date).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** ISO date -> "YYYY-MM-DD" for <input type="date"> */
export const toDateInput = (date) => (date ? new Date(date).toISOString().slice(0, 10) : '');

/** ISO date -> local "YYYY-MM-DDTHH:mm" for <input type="datetime-local"> */
export function toDateTimeLocal(date) {
  if (!date) return '';
  const d = new Date(date);
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

/** Local "YYYY-MM-DDTHH:mm" -> ISO string (or null) for the API */
export const fromDateTimeLocal = (value) => (value ? new Date(value).toISOString() : null);

/** Short random id for list items in the builders */
export const uid = () => Math.random().toString(36).slice(2, 10);

/** Only allow http(s), mailto and tel links from user content */
export function safeUrl(url) {
  if (!url) return '';
  const trimmed = String(url).trim();
  if (/^(https?:|mailto:|tel:)/i.test(trimmed)) return trimmed;
  if (/^[\w.-]+\.[a-z]{2,}/i.test(trimmed)) return `https://${trimmed}`;
  return '';
}
