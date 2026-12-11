/**
 * Starting content for a brand-new event, so the organizer gets a usable
 * landing page, form and ticket immediately and only has to tweak them.
 */

function defaultSections(event) {
  return [
    { key: 'about', type: 'about', title: 'About the Event', visible: true, content: { text: event.description || '' } },
    { key: 'schedule', type: 'schedule', title: 'Event Schedule', visible: true, content: { items: [] } },
    { key: 'speakers', type: 'speakers', title: 'Speakers & Guests', visible: true, content: { items: [] } },
    {
      key: 'venue',
      type: 'venue',
      title: 'Venue Details',
      visible: true,
      content: { address: event.venue || '', mapUrl: '', notes: '' },
    },
    { key: 'faqs', type: 'faqs', title: 'FAQs', visible: true, content: { items: [] } },
    {
      key: 'contact',
      type: 'contact',
      title: 'Contact Information',
      visible: true,
      content: { email: event.contactEmail || '', phone: event.contactPhone || '', text: '' },
    },
  ];
}

function defaultFormFields() {
  return [
    { key: 'full_name', label: 'Full Name', type: 'short_text', required: true, locked: true, options: [] },
    { key: 'email', label: 'Email', type: 'email', required: true, locked: true, options: [] },
    { key: 'phone', label: 'Phone', type: 'phone', required: true, options: [] },
  ];
}

function defaultTickets() {
  return [{ name: 'General', description: 'General admission', quantity: 100 }];
}

module.exports = { defaultSections, defaultFormFields, defaultTickets };
