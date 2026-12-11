import { EMAIL_RE } from './formValidation';
import { toDateInput } from './format';

export const emptyEventValues = {
  name: '',
  description: '',
  category: 'Conference',
  date: '',
  startTime: '10:00',
  endTime: '17:00',
  mode: 'offline',
  venue: '',
  onlineLink: '',
  organizer: { name: '', email: '', phone: '' },
  contactEmail: '',
  contactPhone: '',
  banner: '',
  logo: '',
  images: [],
  videoUrl: '',
};

/** Event from the API -> values for the event details form */
export function eventToValues(event) {
  const values = {};
  Object.keys(emptyEventValues).forEach((key) => {
    values[key] = event[key] ?? emptyEventValues[key];
  });
  values.organizer = { ...emptyEventValues.organizer, ...event.organizer };
  values.date = toDateInput(event.date);
  values.slug = event.slug;
  return values;
}

/**
 * Client-side checks for the event form. `step` limits checks to one step of
 * the create wizard (1 = basics, 2 = when & where, 3 = media & contact).
 */
export function validateEventValues(v, step) {
  const e = {};
  const check = (s) => step === undefined || step === s;

  if (check(1)) {
    if (!v.name || v.name.trim().length < 3) e.name = 'Event name must be at least 3 characters';
    if (!v.description || v.description.trim().length < 10) e.description = 'Add a short description (10+ characters)';
  }
  if (check(2)) {
    if (!v.date) e.date = 'Pick a date';
    if (!v.startTime) e.startTime = 'Required';
    if (!v.endTime) e.endTime = 'Required';
    if (v.startTime && v.endTime && v.endTime <= v.startTime) e.endTime = 'End time must be after start time';
    if (v.mode === 'offline' && !v.venue.trim()) e.venue = 'Venue is required for offline events';
  }
  if (check(3)) {
    if (v.contactEmail && !EMAIL_RE.test(v.contactEmail)) e.contactEmail = 'Enter a valid email';
    if (v.organizer.email && !EMAIL_RE.test(v.organizer.email)) e['organizer.email'] = 'Enter a valid email';
    if (v.videoUrl && !/^https?:\/\//.test(v.videoUrl)) e.videoUrl = 'Enter a full URL starting with https://';
  }
  if (step === undefined && v.slug !== undefined && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v.slug)) {
    e.slug = 'Use lowercase letters, numbers and dashes only';
  }
  return e;
}
