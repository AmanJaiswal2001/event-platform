// Keep in sync with backend/src/config/constants.js

export const EVENT_CATEGORIES = [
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

export const FIELD_TYPES = [
  { value: 'short_text', label: 'Short text' },
  { value: 'long_text', label: 'Long text' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'number', label: 'Number' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'radio', label: 'Radio buttons' },
  { value: 'checkbox', label: 'Checkboxes' },
  { value: 'date', label: 'Date' },
];

export const OPTION_FIELD_TYPES = ['dropdown', 'radio', 'checkbox'];

/** One-click fields for the form builder */
export const PRESET_FIELDS = [
  { key: 'college', label: 'College / University', type: 'short_text' },
  { key: 'course', label: 'Course / Branch', type: 'short_text' },
  { key: 'year_of_study', label: 'Year of Study', type: 'dropdown', options: ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Other'] },
  { key: 'company', label: 'Company', type: 'short_text' },
  { key: 'designation', label: 'Designation', type: 'short_text' },
  { key: 'age', label: 'Age', type: 'number', min: 1, max: 120 },
  { key: 'gender', label: 'Gender', type: 'radio', options: ['Male', 'Female', 'Other', 'Prefer not to say'] },
  { key: 'address', label: 'Address', type: 'long_text' },
];

export const SECTION_TYPES = [
  { type: 'about', label: 'About the Event', content: { text: '' } },
  { type: 'schedule', label: 'Event Schedule', content: { items: [] } },
  { type: 'speakers', label: 'Speakers & Guests', content: { items: [] } },
  { type: 'sponsors', label: 'Sponsors', content: { items: [] } },
  { type: 'venue', label: 'Venue Details', content: { address: '', mapUrl: '', notes: '' } },
  { type: 'faqs', label: 'FAQs', content: { items: [] } },
  { type: 'contact', label: 'Contact Information', content: { email: '', phone: '', text: '' } },
  { type: 'gallery', label: 'Photo Gallery', content: { images: [] } },
];

export const TEMPLATES = [
  { value: 'classic', label: 'Classic', description: 'Full-width banner with centered title' },
  { value: 'modern', label: 'Modern', description: 'Split hero with card sections' },
];

export const FONTS = ['Inter', 'Poppins', 'Merriweather', 'Roboto Mono', 'Playfair Display'];
