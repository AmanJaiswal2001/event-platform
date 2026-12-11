const mongoose = require('mongoose');

const { Schema } = mongoose;

/**
 * A participant's registration for one event.
 * `answers` keeps a snapshot of every submitted field with its label, so the
 * data stays readable even if the organizer later edits or removes a field.
 */
const answerSchema = new Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    type: { type: String, required: true },
    value: { type: Schema.Types.Mixed },
  },
  { _id: false }
);

const registrationSchema = new Schema(
  {
    event: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    // Stored here too, so "all registrations of an organization" is one query
    organization: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    registrationId: { type: String, required: true, unique: true },
    ticket: {
      ticketId: { type: Schema.Types.ObjectId, required: true },
      name: { type: String, required: true },
    },
    // Copied out of answers for fast search / display
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true },
    phone: { type: String, default: '' },
    answers: { type: [answerSchema], default: [] },
  },
  { timestamps: true }
);

// One registration per email per event
registrationSchema.index({ event: 1, email: 1 }, { unique: true });
registrationSchema.index({ event: 1, createdAt: -1 });

module.exports = mongoose.model('Registration', registrationSchema);
