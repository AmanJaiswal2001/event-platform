/**
 * Validates a participant's answers against the event's form fields.
 * The same rules live in frontend/src/lib/formValidation.js for instant
 * feedback, but this server-side copy is the one that is trusted.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9][0-9\s-]{6,14}$/;

function isEmpty(value) {
  return (
    value === undefined ||
    value === null ||
    value === '' ||
    value === false ||
    (Array.isArray(value) && value.length === 0)
  );
}

function checkLength(field, text) {
  if (field.min != null && text.length < field.min) {
    return `${field.label} must be at least ${field.min} characters`;
  }
  if (field.max != null && text.length > field.max) {
    return `${field.label} must be at most ${field.max} characters`;
  }
  return null;
}

/** Returns { value, error } with the value converted to its proper type. */
function checkField(field, raw) {
  const { label, type, options = [] } = field;

  switch (type) {
    case 'short_text':
    case 'long_text': {
      if (typeof raw !== 'string') return { error: `${label} must be text` };
      const limit = type === 'short_text' ? 255 : 5000;
      if (raw.length > limit) return { error: `${label} is too long` };
      return { value: raw, error: checkLength(field, raw) };
    }
    case 'email':
      if (typeof raw !== 'string' || !EMAIL_RE.test(raw)) {
        return { error: 'Enter a valid email address' };
      }
      return { value: raw.toLowerCase() };
    case 'phone':
      if (typeof raw !== 'string' || !PHONE_RE.test(raw)) {
        return { error: 'Enter a valid phone number' };
      }
      return { value: raw };
    case 'number': {
      const num = Number(raw);
      if (raw === '' || Number.isNaN(num)) return { error: `${label} must be a number` };
      if (field.min != null && num < field.min) return { error: `${label} must be at least ${field.min}` };
      if (field.max != null && num > field.max) return { error: `${label} must be at most ${field.max}` };
      return { value: num };
    }
    case 'date':
      if (typeof raw !== 'string' || Number.isNaN(Date.parse(raw))) {
        return { error: `${label} must be a valid date` };
      }
      return { value: raw };
    case 'dropdown':
    case 'radio':
      if (!options.includes(raw)) return { error: `Choose a valid option for ${label}` };
      return { value: raw };
    case 'checkbox':
      // No options = a single "I agree" style checkbox
      if (options.length === 0) {
        if (typeof raw !== 'boolean') return { error: `${label} is invalid` };
        return { value: raw };
      }
      if (!Array.isArray(raw) || raw.some((v) => !options.includes(v))) {
        return { error: `Choose valid options for ${label}` };
      }
      return { value: raw };
    default:
      return { error: `Unknown field type for ${label}` };
  }
}

/**
 * @param fields  event.formFields
 * @param input   object of { [field.key]: value } sent by the browser
 * @returns { errors, answers } - errors is {} when everything is valid
 */
function validateAnswers(fields, input = {}) {
  const errors = {};
  const answers = [];

  fields.forEach((field) => {
    let raw = input[field.key];
    if (typeof raw === 'string') raw = raw.trim();

    if (isEmpty(raw)) {
      if (field.required) errors[field.key] = `${field.label} is required`;
      return;
    }

    const { value, error } = checkField(field, raw);
    if (error) {
      errors[field.key] = error;
    } else {
      answers.push({ key: field.key, label: field.label, type: field.type, value });
    }
  });

  return { errors, answers };
}

module.exports = { validateAnswers, EMAIL_RE, PHONE_RE };
