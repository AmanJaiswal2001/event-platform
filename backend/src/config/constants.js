// Values shared by models, validators and controllers.
// Keep these in sync with frontend/src/lib/constants.js

const FIELD_TYPES = [
  'short_text',
  'long_text',
  'email',
  'phone',
  'number',
  'dropdown',
  'radio',
  'checkbox',
  'date',
];

// Field types that need a list of options
const OPTION_FIELD_TYPES = ['dropdown', 'radio', 'checkbox'];

const SECTION_TYPES = [
  'about',
  'schedule',
  'speakers',
  'sponsors',
  'venue',
  'faqs',
  'contact',
  'gallery',
];

const TEMPLATES = ['classic', 'modern'];

const EVENT_CATEGORIES = [
  'Conference',
  'Workshop',
  'Meetup',
  'Hackathon',
  'Seminar',
  'Webinar',
  'Cultural',
  'Sports',
  'Other',
];

const EVENT_STATUS = ['draft', 'published', 'cancelled'];

module.exports = {
  FIELD_TYPES,
  OPTION_FIELD_TYPES,
  SECTION_TYPES,
  TEMPLATES,
  EVENT_CATEGORIES,
  EVENT_STATUS,
};
