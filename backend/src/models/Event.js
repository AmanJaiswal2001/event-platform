const mongoose = require('mongoose');
const {
  FIELD_TYPES,
  SECTION_TYPES,
  TEMPLATES,
  EVENT_STATUS,
} = require('../config/constants');

const { Schema } = mongoose;

/**
 * One block of the landing page (About, Schedule, Speakers, ...).
 * `content` shape depends on `type`, so it is stored as a flexible object,
 * e.g. schedule -> { items: [{ time, title, description }] }.
 * Array order = order on the page.
 */
const sectionSchema = new Schema(
  {
    key: { type: String, required: true }, // stable id used by the builder UI
    type: { type: String, enum: SECTION_TYPES, required: true },
    title: { type: String, default: '' },
    visible: { type: Boolean, default: true },
    content: { type: Schema.Types.Mixed, default: {} },
  },
  { _id: false }
);

/** One field of the dynamic registration form. */
const formFieldSchema = new Schema(
  {
    key: { type: String, required: true }, // answers are stored under this key
    label: { type: String, required: true },
    type: { type: String, enum: FIELD_TYPES, required: true },
    required: { type: Boolean, default: false },
    placeholder: { type: String, default: '' },
    options: { type: [String], default: [] }, // dropdown / radio / checkbox
    // Optional rules: length for text fields, value range for number fields
    min: { type: Number },
    max: { type: Number },
    locked: { type: Boolean, default: false }, // name & email can't be removed
  },
  { _id: false }
);

const ticketSchema = new Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  quantity: { type: Number, required: true, min: 1 },
  sold: { type: Number, default: 0, min: 0 },
});

const eventSchema = new Schema(
  {
    organization: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },

    // Basic details
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, default: '' },
    category: { type: String, default: 'Other' },
    date: { type: Date, required: true },
    startTime: { type: String, required: true }, // "HH:mm"
    endTime: { type: String, required: true },
    mode: { type: String, enum: ['offline', 'online'], default: 'offline' },
    venue: { type: String, default: '' },
    onlineLink: { type: String, default: '' },
    organizer: {
      name: { type: String, default: '' },
      email: { type: String, default: '' },
      phone: { type: String, default: '' },
    },
    contactEmail: { type: String, default: '' },
    contactPhone: { type: String, default: '' },

    // Media
    banner: { type: String, default: '' },
    logo: { type: String, default: '' },
    images: { type: [String], default: [] },
    videoUrl: { type: String, default: '' },

    // Publishing
    status: { type: String, enum: EVENT_STATUS, default: 'draft', index: true },
    registrationsClosed: { type: Boolean, default: false },

    // Capacity (0 = no event-wide limit, only per-ticket limits apply)
    maxRegistrations: { type: Number, default: 0, min: 0 },
    totalRegistrations: { type: Number, default: 0, min: 0 },
    registrationStart: { type: Date },
    registrationEnd: { type: Date },
    tickets: { type: [ticketSchema], default: [] },

    // Landing page builder
    landing: {
      template: { type: String, enum: TEMPLATES, default: 'classic' },
      theme: {
        primaryColor: { type: String, default: '#4f46e5' },
        backgroundColor: { type: String, default: '#ffffff' },
        textColor: { type: String, default: '#111827' },
        fontFamily: { type: String, default: 'Inter' },
      },
      heading: { type: String, default: '' },
      subheading: { type: String, default: '' },
      highlights: { type: [String], default: [] },
      sections: { type: [sectionSchema], default: [] },
    },

    // Registration form builder
    formFields: { type: [formFieldSchema], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Event', eventSchema);
