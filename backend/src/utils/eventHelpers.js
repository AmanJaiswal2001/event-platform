const crypto = require('crypto');
const Event = require('../models/Event');
const ApiError = require('./ApiError');

/**
 * Loads an event only if it belongs to the logged-in organization.
 * This is the server-side access control: another org's event id gives 404.
 */
async function findOwnEvent(eventId, orgId) {
  const event = await Event.findOne({ _id: eventId, organization: orgId });
  if (!event) throw new ApiError(404, 'Event not found');
  return event;
}

/** Can people register right now? Returns { open, reason }. */
function getRegistrationState(event, now = new Date()) {
  if (event.status === 'cancelled') return { open: false, reason: 'This event has been cancelled' };
  if (event.status !== 'published') return { open: false, reason: 'This event is not published' };
  if (event.registrationsClosed) return { open: false, reason: 'Registrations are closed' };
  if (event.registrationStart && now < event.registrationStart) {
    return { open: false, reason: 'Registrations have not started yet' };
  }
  if (event.registrationEnd && now > event.registrationEnd) {
    return { open: false, reason: 'Registrations have ended' };
  }
  if (seatsRemaining(event) <= 0) return { open: false, reason: 'All seats are booked' };
  return { open: true, reason: null };
}

/** Seats left across all tickets, also capped by the event-wide limit. */
function seatsRemaining(event) {
  const ticketSeats = event.tickets.reduce((sum, t) => sum + Math.max(t.quantity - t.sold, 0), 0);
  if (!event.maxRegistrations) return ticketSeats;
  return Math.min(ticketSeats, Math.max(event.maxRegistrations - event.totalRegistrations, 0));
}

/** e.g. REG-7K3F9Q2A (8 random chars, no confusing 0/O/1/I) */
function generateRegistrationId() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(8);
  let id = '';
  for (let i = 0; i < bytes.length; i += 1) id += alphabet[bytes[i] % alphabet.length];
  return `REG-${id}`;
}

/** Start of today (UTC) - used to split upcoming and past events. */
function startOfToday() {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0); // event dates are stored as UTC midnight
  return d;
}

module.exports = {
  findOwnEvent,
  getRegistrationState,
  seatsRemaining,
  generateRegistrationId,
  startOfToday,
};
