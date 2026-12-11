const Organization = require('./models/Organization');
const Event = require('./models/Event');
const { defaultFormFields, defaultSections } = require('./utils/defaults');

const DEMO = { email: 'demo@eventhub.test', password: 'Demo@1234' };

/** Creates a demo organization with one published event, only if the DB is empty. */
async function seedDemoData() {
  if (await Organization.exists({})) return;

  const org = await Organization.create({
    name: 'Demo College Tech Club',
    email: DEMO.email,
    phone: '+91 98765 43210',
    password: DEMO.password,
    description: 'A demo organization for trying out EventHub.',
  });

  const date = new Date();
  date.setUTCDate(date.getUTCDate() + 30);
  date.setUTCHours(0, 0, 0, 0);

  const base = {
    name: 'TechFest 2027',
    description: 'A full day of talks, workshops and a hackathon for students and developers.',
    venue: 'Main Auditorium, Demo College, Pune',
    contactEmail: 'techfest@demo.test',
    contactPhone: '+91 98765 43210',
  };
  const sections = defaultSections(base);
  sections.find((s) => s.type === 'schedule').content.items = [
    { time: '10:00 AM', title: 'Opening keynote', description: 'The future of web development' },
    { time: '11:30 AM', title: 'Workshops', description: 'Hands-on React and Node.js sessions' },
    { time: '02:00 PM', title: 'Hackathon', description: '4-hour build sprint with prizes' },
  ];
  sections.find((s) => s.type === 'faqs').content.items = [
    { question: 'Is it free?', answer: 'Yes, registration is completely free.' },
    { question: 'Do I need a laptop?', answer: 'Bring one for the workshops and hackathon.' },
  ];

  await Event.create({
    ...base,
    organization: org._id,
    slug: 'techfest-2027',
    category: 'Conference',
    date,
    startTime: '10:00',
    endTime: '18:00',
    mode: 'offline',
    status: 'published',
    organizer: { name: 'Tech Club', email: 'techfest@demo.test', phone: '+91 98765 43210' },
    tickets: [
      { name: 'General', description: 'Full-day access', quantity: 100 },
      { name: 'Student Pass', description: 'Valid college ID required', quantity: 50 },
      { name: 'VIP', description: 'Front-row seating + swag', quantity: 10 },
    ],
    formFields: [
      ...defaultFormFields(),
      { key: 'college', label: 'College / University', type: 'short_text', required: true, options: [] },
      { key: 'year_of_study', label: 'Year of Study', type: 'dropdown', required: false, options: ['1st Year', '2nd Year', '3rd Year', '4th Year'] },
    ],
    landing: {
      heading: 'TechFest 2027',
      subheading: 'Talks, workshops and a hackathon. One day, free for everyone.',
      highlights: ['20+ speakers', 'Hackathon prizes', 'Free lunch'],
      sections,
    },
  });

  console.log(`[seed] demo account created: ${DEMO.email} / ${DEMO.password}`);
}

module.exports = { seedDemoData, DEMO };

// `npm run seed` -> seed a real database from MONGO_URI
if (require.main === module) {
  const mongoose = require('mongoose');
  const connectDB = require('./config/db');
  connectDB()
    .then(seedDemoData)
    .catch((err) => console.error(err))
    .finally(() => mongoose.disconnect());
}
