/**
 * Client-side copy of backend/src/utils/formValidation.js.
 * Gives instant feedback; the server validates again and has the final say.
 */

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_RE = /^\+?[0-9][0-9\s-]{6,14}$/;

const isEmpty = (v) =>
  v === undefined || v === null || v === false || (typeof v === 'string' && v.trim() === '') || (Array.isArray(v) && v.length === 0);

/** Returns an error message for one field, or '' if it is valid */
export function validateField(field, value) {
  const { label, type, options = [], min, max } = field;
  const hasMin = min !== null && min !== undefined && min !== '';
  const hasMax = max !== null && max !== undefined && max !== '';

  if (isEmpty(value)) return field.required ? `${label} is required` : '';
  const text = typeof value === 'string' ? value.trim() : value;

  switch (type) {
    case 'short_text':
    case 'long_text':
      if (hasMin && text.length < Number(min)) return `${label} must be at least ${min} characters`;
      if (hasMax && text.length > Number(max)) return `${label} must be at most ${max} characters`;
      return '';
    case 'email':
      return EMAIL_RE.test(text) ? '' : 'Enter a valid email address';
    case 'phone':
      return PHONE_RE.test(text) ? '' : 'Enter a valid phone number';
    case 'number': {
      const num = Number(text);
      if (Number.isNaN(num)) return `${label} must be a number`;
      if (hasMin && num < Number(min)) return `${label} must be at least ${min}`;
      if (hasMax && num > Number(max)) return `${label} must be at most ${max}`;
      return '';
    }
    case 'date':
      return Number.isNaN(Date.parse(text)) ? `${label} must be a valid date` : '';
    case 'dropdown':
    case 'radio':
      return options.includes(text) ? '' : `Choose a valid option for ${label}`;
    case 'checkbox':
      if (options.length === 0) return '';
      return Array.isArray(value) && value.every((v) => options.includes(v)) ? '' : `Choose valid options for ${label}`;
    default:
      return '';
  }
}

/** Validates all fields. Returns { [key]: message } (empty object = valid) */
export function validateAnswers(fields, values) {
  const errors = {};
  fields.forEach((field) => {
    const error = validateField(field, values[field.key]);
    if (error) errors[field.key] = error;
  });
  return errors;
}
