const { z } = require('zod');
const {
  FIELD_TYPES,
  OPTION_FIELD_TYPES,
  SECTION_TYPES,
  TEMPLATES,
  EVENT_CATEGORIES,
} = require('../config/constants');

// ---------- small helpers ----------
const text = (max) => z.string().trim().max(max).optional().default('');
const optionalEmail = z.union([z.literal(''), z.string().trim().email('Enter a valid email')]).optional().default('');
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be HH:mm');
const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Color must look like #1a2b3c');
const imagePath = z.string().trim().max(500).optional().default('');
const optionalDate = z
  .union([z.literal(''), z.null(), z.string().datetime({ offset: true, message: 'Invalid date' })])
  .optional()
  .transform((v) => (v ? new Date(v) : null));

// ---------- event details (create + edit) ----------
const eventDetailsSchema = z
  .object({
    name: z.string().trim().min(3, 'Event name must be at least 3 characters').max(120),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'URL can only use letters, numbers and dashes')
      .max(60)
      .optional(),
    description: text(5000),
    category: z.enum(EVENT_CATEGORIES).default('Other'),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick a date')
      .transform((v) => new Date(`${v}T00:00:00Z`)), // stored as UTC midnight
    startTime: time,
    endTime: time,
    mode: z.enum(['offline', 'online']).default('offline'),
    venue: text(300),
    onlineLink: text(500),
    organizer: z
      .object({ name: text(120), email: optionalEmail, phone: text(30) })
      .optional()
      .default({}),
    contactEmail: optionalEmail,
    contactPhone: text(30),
    banner: imagePath,
    logo: imagePath,
    images: z.array(z.string().max(500)).max(10).optional().default([]),
    videoUrl: z.union([z.literal(''), z.string().url('Enter a valid video URL')]).optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (data.endTime <= data.startTime) {
      ctx.addIssue({ code: 'custom', path: ['endTime'], message: 'End time must be after start time' });
    }
    if (data.mode === 'offline' && !data.venue) {
      ctx.addIssue({ code: 'custom', path: ['venue'], message: 'Venue is required for offline events' });
    }
  });

// ---------- landing page builder ----------
const sectionSchema = z.object({
  key: z.string().min(1).max(50),
  type: z.enum(SECTION_TYPES),
  title: text(120),
  visible: z.boolean().default(true),
  // Shape depends on section type. It's only ever rendered as text by React.
  content: z.record(z.any()).default({}),
});

const landingSchema = z.object({
  template: z.enum(TEMPLATES).default('classic'),
  theme: z.object({
    primaryColor: hexColor,
    backgroundColor: hexColor,
    textColor: hexColor,
    fontFamily: z.enum(['Inter', 'Poppins', 'Merriweather', 'Roboto Mono', 'Playfair Display']),
  }),
  heading: text(150),
  subheading: text(300),
  highlights: z.array(z.string().trim().max(150)).max(20).default([]),
  sections: z.array(sectionSchema).max(20),
});

// ---------- registration form builder ----------
const formFieldSchema = z.object({
  key: z.string().regex(/^[a-z0-9_]{1,50}$/, 'Invalid field key'),
  label: z.string().trim().min(1, 'Every field needs a label').max(100),
  type: z.enum(FIELD_TYPES),
  required: z.boolean().default(false),
  placeholder: text(150),
  options: z.array(z.string().trim().min(1).max(100)).max(50).default([]),
  min: z.number().nullable().optional(),
  max: z.number().nullable().optional(),
});

const formSchema = z
  .object({ fields: z.array(formFieldSchema).min(1).max(50) })
  .superRefine(({ fields }, ctx) => {
    const keys = new Set();
    fields.forEach((field, i) => {
      if (keys.has(field.key)) {
        ctx.addIssue({ code: 'custom', path: ['fields', i, 'key'], message: `Duplicate field "${field.label}"` });
      }
      keys.add(field.key);

      // Dropdown & radio need choices. A checkbox without options is a single "I agree" box.
      if (OPTION_FIELD_TYPES.includes(field.type) && field.type !== 'checkbox' && field.options.length < 1) {
        ctx.addIssue({ code: 'custom', path: ['fields', i, 'options'], message: `"${field.label}" needs at least one option` });
      }
      if (field.min != null && field.max != null && field.min > field.max) {
        ctx.addIssue({ code: 'custom', path: ['fields', i, 'min'], message: `"${field.label}": min is greater than max` });
      }
    });
  });

// ---------- tickets & capacity ----------
const ticketsSchema = z
  .object({
    tickets: z
      .array(
        z.object({
          _id: z.string().optional(),
          name: z.string().trim().min(1, 'Ticket name is required').max(60),
          description: text(200),
          quantity: z.number().int().min(1, 'Quantity must be at least 1').max(100000),
        })
      )
      .min(1, 'Add at least one ticket category')
      .max(20),
    maxRegistrations: z.number().int().min(0).default(0),
    registrationStart: optionalDate,
    registrationEnd: optionalDate,
  })
  .superRefine((data, ctx) => {
    if (data.registrationStart && data.registrationEnd && data.registrationEnd <= data.registrationStart) {
      ctx.addIssue({ code: 'custom', path: ['registrationEnd'], message: 'End must be after start' });
    }
  });

const statusSchema = z.object({
  action: z.enum(['publish', 'unpublish', 'close', 'reopen', 'cancel']),
});

module.exports = {
  eventDetailsSchema,
  landingSchema,
  formSchema,
  ticketsSchema,
  statusSchema,
};
