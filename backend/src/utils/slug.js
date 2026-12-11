const Event = require('../models/Event');

/** "TechFest 2027!" -> "techfest-2027" */
function slugify(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

/**
 * Returns a slug no other event uses: techfest-2027, techfest-2027-2, ...
 * `excludeEventId` lets an event keep its own slug when it is edited.
 */
async function uniqueSlug(text, excludeEventId) {
  const base = slugify(text) || 'event';
  let candidate = base;
  let counter = 2;

  // eslint-disable-next-line no-await-in-loop
  while (await Event.exists({ slug: candidate, _id: { $ne: excludeEventId } })) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  return candidate;
}

module.exports = { slugify, uniqueSlug };
