const express = require('express');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');
const { signupSchema, loginSchema } = require('../validators/authValidators');
const {
  eventDetailsSchema,
  landingSchema,
  formSchema,
  ticketsSchema,
  statusSchema,
} = require('../validators/eventValidators');

const auth = require('../controllers/authController');
const dashboard = require('../controllers/dashboardController');
const events = require('../controllers/eventController');
const participants = require('../controllers/participantController');
const publicApi = require('../controllers/publicController');
const uploads = require('../controllers/uploadController');

const router = express.Router();

// ---------- Auth ----------
router.post('/auth/signup', uploadImage.single('logo'), validate(signupSchema), auth.signup);
router.post('/auth/login', validate(loginSchema), auth.login);
router.get('/auth/me', requireAuth, auth.me);

// ---------- Public (no login) ----------
router.get('/public/events/:slug', publicApi.getPublicEvent);
router.post('/public/events/:slug/register', publicApi.register);
router.get('/public/registrations/:registrationId', publicApi.getPublicRegistration);

// ---------- Organization (login required) ----------
router.use(requireAuth);

router.get('/dashboard', dashboard.getDashboard);
router.post('/uploads', uploadImage.single('image'), uploads.uploadImage);

router.get('/events', events.listEvents);
router.post('/events', validate(eventDetailsSchema), events.createEvent);
router.get('/events/:id', events.getEvent);
router.put('/events/:id', validate(eventDetailsSchema), events.updateEventDetails);
router.delete('/events/:id', events.deleteEvent);
router.put('/events/:id/landing', validate(landingSchema), events.updateLanding);
router.put('/events/:id/form', validate(formSchema), events.updateForm);
router.put('/events/:id/tickets', validate(ticketsSchema), events.updateTickets);
router.patch('/events/:id/status', validate(statusSchema), events.updateStatus);
router.get('/events/:id/stats', events.getEventStats);

router.get('/events/:id/registrations', participants.listParticipants);
router.get('/events/:id/registrations/export', participants.exportParticipants);
router.get('/events/:id/registrations/:registrationId', participants.getParticipant);

module.exports = router;
