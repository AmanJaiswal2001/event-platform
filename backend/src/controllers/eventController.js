const mongoose = require('mongoose');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { uniqueSlug } = require('../utils/slug');
const { findOwnEvent, getRegistrationState, seatsRemaining } = require('../utils/eventHelpers');
const { defaultSections, defaultFormFields, defaultTickets } = require('../utils/defaults');

/** Event + a few computed values the dashboard UI needs */
function withComputed(event) {
  return {
    ...event.toObject(),
    seatsRemaining: seatsRemaining(event),
    registrationState: getRegistrationState(event),
  };
}

// GET /api/events
const listEvents = asyncHandler(async (req, res) => {
  const events = await Event.find({ organization: req.org._id })
    .sort({ date: -1 })
    .select('-landing -formFields');
  res.json({ events: events.map(withComputed) });
});

// POST /api/events
const createEvent = asyncHandler(async (req, res) => {
  const data = req.body;
  const slug = await uniqueSlug(data.slug || data.name);

  const event = await Event.create({
    ...data,
    slug,
    organization: req.org._id,
    tickets: defaultTickets(),
    formFields: defaultFormFields(),
    landing: {
      heading: data.name,
      subheading: data.description.slice(0, 200),
      sections: defaultSections(data),
    },
  });

  res.status(201).json({ event: withComputed(event) });
});

// GET /api/events/:id
const getEvent = asyncHandler(async (req, res) => {
  const event = await findOwnEvent(req.params.id, req.org._id);
  res.json({ event: withComputed(event) });
});

// PUT /api/events/:id   (basic details + media)
const updateEventDetails = asyncHandler(async (req, res) => {
  const event = await findOwnEvent(req.params.id, req.org._id);
  const { slug, ...details } = req.body;

  if (slug && slug !== event.slug) {
    if (await Event.exists({ slug, _id: { $ne: event._id } })) {
      throw new ApiError(409, 'This URL is already taken', { slug: 'Choose another URL' });
    }
    event.slug = slug;
  }

  event.set(details);
  await event.save();
  res.json({ event: withComputed(event) });
});

// PUT /api/events/:id/landing
const updateLanding = asyncHandler(async (req, res) => {
  const event = await findOwnEvent(req.params.id, req.org._id);
  event.landing = req.body;
  await event.save();
  res.json({ event: withComputed(event) });
});

// PUT /api/events/:id/form
const updateForm = asyncHandler(async (req, res) => {
  const event = await findOwnEvent(req.params.id, req.org._id);
  const { fields } = req.body;

  // Name and email are always collected: we need them for the participant
  // list and to send the confirmation email.
  const required = { full_name: 'short_text', email: 'email' };
  Object.entries(required).forEach(([key, type]) => {
    const field = fields.find((f) => f.key === key);
    if (!field) throw new ApiError(400, `The "${key === 'email' ? 'Email' : 'Full Name'}" field can't be removed`);
    Object.assign(field, { type, required: true, locked: true });
  });

  event.formFields = fields;
  await event.save();
  res.json({ event: withComputed(event) });
});

// PUT /api/events/:id/tickets
const updateTickets = asyncHandler(async (req, res) => {
  const event = await findOwnEvent(req.params.id, req.org._id);
  const { tickets, maxRegistrations, registrationStart, registrationEnd } = req.body;

  // Match incoming tickets to existing ones so the "sold" count is kept
  const nextTickets = tickets.map((t) => {
    const existing = t._id ? event.tickets.id(t._id) : null;
    const sold = existing ? existing.sold : 0;
    if (t.quantity < sold) {
      throw new ApiError(400, `"${t.name}" already has ${sold} registrations; quantity can't be lower`);
    }
    return { _id: existing ? existing._id : undefined, name: t.name, description: t.description, quantity: t.quantity, sold };
  });

  const keptIds = new Set(nextTickets.filter((t) => t._id).map((t) => String(t._id)));
  const removedWithSales = event.tickets.find((t) => !keptIds.has(String(t._id)) && t.sold > 0);
  if (removedWithSales) {
    throw new ApiError(400, `"${removedWithSales.name}" has registrations and can't be deleted`);
  }

  if (maxRegistrations > 0 && maxRegistrations < event.totalRegistrations) {
    throw new ApiError(400, `There are already ${event.totalRegistrations} registrations; the limit can't be lower`);
  }

  event.tickets = nextTickets;
  event.maxRegistrations = maxRegistrations;
  event.registrationStart = registrationStart;
  event.registrationEnd = registrationEnd;
  await event.save();
  res.json({ event: withComputed(event) });
});

// PATCH /api/events/:id/status   { action: publish | unpublish | close | reopen | cancel }
const updateStatus = asyncHandler(async (req, res) => {
  const event = await findOwnEvent(req.params.id, req.org._id);
  const { action } = req.body;

  if (event.status === 'cancelled') throw new ApiError(400, 'A cancelled event can no longer be changed');

  switch (action) {
    case 'publish':
      if (!event.tickets.length) throw new ApiError(400, 'Add at least one ticket category before publishing');
      event.status = 'published';
      break;
    case 'unpublish':
      event.status = 'draft';
      break;
    case 'close':
      event.registrationsClosed = true;
      break;
    case 'reopen':
      event.registrationsClosed = false;
      break;
    case 'cancel':
      event.status = 'cancelled';
      event.registrationsClosed = true;
      break;
    default:
      throw new ApiError(400, 'Unknown action');
  }

  await event.save();
  res.json({ event: withComputed(event) });
});

// DELETE /api/events/:id   (also deletes its registrations)
const deleteEvent = asyncHandler(async (req, res) => {
  const event = await findOwnEvent(req.params.id, req.org._id);
  await Registration.deleteMany({ event: event._id });
  await event.deleteOne();
  res.status(204).end();
});

// GET /api/events/:id/stats
const getEventStats = asyncHandler(async (req, res) => {
  const event = await findOwnEvent(req.params.id, req.org._id);

  const timeline = await Registration.aggregate([
    { $match: { event: new mongoose.Types.ObjectId(event._id) } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, date: '$_id', count: 1 } },
  ]);

  res.json({
    totalRegistrations: event.totalRegistrations,
    maxRegistrations: event.maxRegistrations,
    seatsRemaining: seatsRemaining(event),
    tickets: event.tickets.map((t) => ({
      _id: t._id,
      name: t.name,
      quantity: t.quantity,
      sold: t.sold,
      remaining: Math.max(t.quantity - t.sold, 0),
    })),
    timeline,
  });
});

module.exports = {
  listEvents,
  createEvent,
  getEvent,
  updateEventDetails,
  updateLanding,
  updateForm,
  updateTickets,
  updateStatus,
  deleteEvent,
  getEventStats,
};
