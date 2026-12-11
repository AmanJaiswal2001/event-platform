const nodemailer = require('nodemailer');
const env = require('../config/env');

let transporter;

/** SMTP when configured, otherwise a transport that just returns the email as JSON. */
function getTransporter() {
  if (transporter) return transporter;

  if (env.smtp.host) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: { user: env.smtp.user, pass: env.smtp.pass },
    });
  } else {
    transporter = nodemailer.createTransport({ jsonTransport: true });
  }
  return transporter;
}

const escapeHtml = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function sendRegistrationEmail({ registration, event }) {
  const eventDate = new Date(event.date).toDateString();
  const ticketLink = `${env.clientUrl}/registration/${registration.registrationId}`;
  const where = event.mode === 'online' ? 'Online' : event.venue;

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto">
      <h2>You're registered for ${escapeHtml(event.name)}!</h2>
      <p>Hi ${escapeHtml(registration.name)},</p>
      <p>Your registration is confirmed. Keep this email for entry.</p>
      <table cellpadding="6" style="border-collapse:collapse">
        <tr><td><b>Registration ID</b></td><td>${registration.registrationId}</td></tr>
        <tr><td><b>Ticket</b></td><td>${escapeHtml(registration.ticket.name)}</td></tr>
        <tr><td><b>Date</b></td><td>${eventDate}, ${event.startTime} - ${event.endTime}</td></tr>
        <tr><td><b>Where</b></td><td>${escapeHtml(where)}</td></tr>
      </table>
      <p><a href="${ticketLink}">View / download your ticket</a></p>
    </div>`;

  const info = await getTransporter().sendMail({
    from: env.mailFrom,
    to: registration.email,
    subject: `Registration confirmed: ${event.name}`,
    html,
  });

  if (!env.smtp.host) {
    console.log(`[mail] SMTP not configured. Email to ${registration.email} not sent (ticket: ${ticketLink})`);
  }
  return info;
}

module.exports = { sendRegistrationEmail };
