const mongoose = require('mongoose');
const Registration = require('../models/Registration');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { findOwnEvent } = require('../utils/eventHelpers');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Builds the Mongo filter from ?search=&ticket=&from=&to= */
function buildFilter(eventId, query) {
  const filter = { event: eventId };
  const { search, ticket, from, to } = query;

  if (search && String(search).trim()) {
    const rx = new RegExp(escapeRegex(String(search).trim()), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }
  if (ticket && mongoose.isValidObjectId(ticket)) {
    filter['ticket.ticketId'] = new mongoose.Types.ObjectId(String(ticket));
  }
  const fromDate = from ? new Date(`${from}T00:00:00Z`) : null;
  const toDate = to ? new Date(`${to}T23:59:59.999Z`) : null;
  if ((fromDate && !Number.isNaN(fromDate.getTime())) || (toDate && !Number.isNaN(toDate.getTime()))) {
    filter.createdAt = {};
    if (fromDate && !Number.isNaN(fromDate.getTime())) filter.createdAt.$gte = fromDate;
    if (toDate && !Number.isNaN(toDate.getTime())) filter.createdAt.$lte = toDate;
  }
  return filter;
}

// GET /api/events/:id/registrations?search=&ticket=&from=&to=&page=
const listParticipants = asyncHandler(async (req, res) => {
  const event = await findOwnEvent(req.params.id, req.org._id);
  const filter = buildFilter(event._id, req.query);

  const limit = 20;
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);

  const [items, total] = await Promise.all([
    Registration.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select('registrationId name email phone ticket createdAt'),
    Registration.countDocuments(filter),
  ]);

  res.json({ items, total, page, pages: Math.max(Math.ceil(total / limit), 1) });
});

// GET /api/events/:id/registrations/:registrationId
const getParticipant = asyncHandler(async (req, res) => {
  const event = await findOwnEvent(req.params.id, req.org._id);
  const registration = await Registration.findOne({
    event: event._id,
    registrationId: req.params.registrationId,
  });
  if (!registration) throw new ApiError(404, 'Participant not found');
  res.json({ registration });
});

/** CSV-safe cell: quotes, and a leading ' so Excel won't run "=..." as a formula */
function csvCell(value) {
  let text = Array.isArray(value) ? value.join('; ') : String(value ?? '');
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

// GET /api/events/:id/registrations/export  -> participants.csv (same filters as the list)
const exportParticipants = asyncHandler(async (req, res) => {
  const event = await findOwnEvent(req.params.id, req.org._id);
  const registrations = await Registration.find(buildFilter(event._id, req.query)).sort({ createdAt: 1 });

  // Columns: current form fields, plus any older fields that only exist in past answers
  const columns = event.formFields.map((f) => ({ key: f.key, label: f.label }));
  registrations.forEach((r) =>
    r.answers.forEach((a) => {
      if (!columns.some((c) => c.key === a.key)) columns.push({ key: a.key, label: a.label });
    })
  );

  const header = ['Registration ID', 'Ticket', 'Registered At', ...columns.map((c) => c.label)];
  const rows = registrations.map((r) => {
    const answers = Object.fromEntries(r.answers.map((a) => [a.key, a.value]));
    return [r.registrationId, r.ticket.name, r.createdAt.toISOString(), ...columns.map((c) => answers[c.key])];
  });

  const csv = [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${event.slug}-participants.csv"`);
  res.send(`﻿${csv}`); // BOM so Excel reads UTF-8 correctly
});

module.exports = { listParticipants, getParticipant, exportParticipants };
