const mongoose = require('mongoose');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { validateAnswers } = require('../utils/formValidation');
const { getRegistrationState, seatsRemaining, generateRegistrationId } = require('../utils/eventHelpers');
const { sendRegistrationEmail } = require('../utils/mailer');

/** Finds a public event by slug. Drafts and deactivated organizations return 404. */
async function findPublicEvent(slug) {
  const event = await Event.findOne({ slug, status: { $in: ['published', 'cancelled'] } }).populate(
    'organization',
    'name logo isActive'
  );
  if (!event || !event.organization?.isActive) throw new ApiError(404, 'Event not found');
  return event;
}

/** Only the fields a visitor should see (no internal counters or org details) */
function toPublicEvent(event) {
  const e = event.toObject();
  return {
    _id: e._id,
    slug: e.slug,
    name: e.name,
    description: e.description,
    category: e.category,
    date: e.date,
    startTime: e.startTime,
    endTime: e.endTime,
    mode: e.mode,
    venue: e.venue,
    onlineLink: e.onlineLink,
    organizer: e.organizer,
    contactEmail: e.contactEmail,
    contactPhone: e.contactPhone,
    banner: e.banner,
    logo: e.logo,
    images: e.images,
    videoUrl: e.videoUrl,
    status: e.status,
    registrationStart: e.registrationStart,
    registrationEnd: e.registrationEnd,
    landing: e.landing,
    formFields: e.formFields,
    tickets: e.tickets.map((t) => ({
      _id: t._id,
      name: t.name,
      description: t.description,
      quantity: t.quantity,
      remaining: Math.max(t.quantity - t.sold, 0),
    })),
    seatsRemaining: seatsRemaining(event),
    registrationState: getRegistrationState(event),
    organization: { name: e.organization.name, logo: e.organization.logo },
  };
}

// GET /api/public/events/:slug
const getPublicEvent = asyncHandler(async (req, res) => {
  const event = await findPublicEvent(req.params.slug);
  res.json({ event: toPublicEvent(event) });
});

// POST /api/public/events/:slug/register   { ticketId, answers: { [fieldKey]: value } }
const register = asyncHandler(async (req, res) => {
  const event = await findPublicEvent(req.params.slug);

  const state = getRegistrationState(event);
  if (!state.open) throw new ApiError(400, state.reason);

  const { ticketId, answers: input } = req.body || {};
  const ticket = mongoose.isValidObjectId(ticketId) ? event.tickets.id(ticketId) : null;
  if (!ticket) throw new ApiError(400, 'Please choose a ticket', { ticketId: 'Please choose a ticket' });

  const { errors, answers } = validateAnswers(event.formFields, input && typeof input === 'object' ? input : {});
  if (Object.keys(errors).length) throw new ApiError(400, 'Please fix the highlighted fields', errors);

  const answerOf = (key) => answers.find((a) => a.key === key)?.value;
  const email = answerOf('email');
  const name = answerOf('full_name');
  const phone = answers.find((a) => a.type === 'phone')?.value || '';

  if (await Registration.exists({ event: event._id, email })) {
    throw new ApiError(409, 'This email is already registered for this event', { email: 'Already registered' });
  }

  // Reserve a seat atomically: the update only matches if the chosen ticket
  // still has seats AND the event-wide limit isn't reached. Two people can't
  // grab the last seat at the same time.
  const reserved = await Event.updateOne(
    {
      _id: event._id,
      $expr: {
        $and: [
          { $or: [{ $eq: ['$maxRegistrations', 0] }, { $lt: ['$totalRegistrations', '$maxRegistrations'] }] },
          {
            $gt: [
              {
                $size: {
                  $filter: {
                    input: '$tickets',
                    as: 't',
                    cond: { $and: [{ $eq: ['$$t._id', ticket._id] }, { $lt: ['$$t.sold', '$$t.quantity'] }] },
                  },
                },
              },
              0,
            ],
          },
        ],
      },
    },
    { $inc: { totalRegistrations: 1, 'tickets.$[t].sold': 1 } },
    { arrayFilters: [{ 't._id': ticket._id }] }
  );
  if (reserved.modifiedCount === 0) throw new ApiError(409, `Sorry, "${ticket.name}" is sold out`);

  let registration;
  try {
    registration = await Registration.create({
      event: event._id,
      organization: event.organization._id,
      registrationId: generateRegistrationId(),
      ticket: { ticketId: ticket._id, name: ticket.name },
      name,
      email,
      phone,
      answers,
    });
  } catch (err) {
    // Give the seat back if saving failed (e.g. duplicate email race)
    await Event.updateOne(
      { _id: event._id },
      { $inc: { totalRegistrations: -1, 'tickets.$[t].sold': -1 } },
      { arrayFilters: [{ 't._id': ticket._id }] }
    );
    if (err.code === 11000) throw new ApiError(409, 'This email is already registered for this event');
    throw err;
  }

  // Email is sent in the background; a mail failure must not fail the registration
  sendRegistrationEmail({ registration, event }).catch((err) => console.error('[mail] failed:', err.message));

  res.status(201).json({ registrationId: registration.registrationId });
});

// GET /api/public/registrations/:registrationId   (confirmation page / ticket)
const getPublicRegistration = asyncHandler(async (req, res) => {
  const registration = await Registration.findOne({ registrationId: req.params.registrationId }).populate(
    'event',
    'name slug date startTime endTime mode venue onlineLink banner landing.theme'
  );
  if (!registration || !registration.event) throw new ApiError(404, 'Registration not found');

  res.json({
    registration: {
      registrationId: registration.registrationId,
      name: registration.name,
      email: registration.email,
      ticket: registration.ticket.name,
      createdAt: registration.createdAt,
      event: registration.event,
    },
  });
});

module.exports = { getPublicEvent, register, getPublicRegistration };
