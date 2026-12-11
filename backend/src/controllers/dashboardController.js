const Event = require('../models/Event');
const Registration = require('../models/Registration');
const asyncHandler = require('../utils/asyncHandler');
const { startOfToday } = require('../utils/eventHelpers');

const EVENT_CARD_FIELDS = 'name slug date startTime endTime status registrationsClosed totalRegistrations banner mode venue';

// GET /api/dashboard
const getDashboard = asyncHandler(async (req, res) => {
  const organization = req.org._id;
  const today = startOfToday();

  const [totalEvents, activeEvents, totalRegistrations, upcomingEvents, pastEvents, recentRegistrations] =
    await Promise.all([
      Event.countDocuments({ organization }),
      // "Active" = published and not finished yet
      Event.countDocuments({ organization, status: 'published', date: { $gte: today } }),
      Registration.countDocuments({ organization }),
      Event.find({ organization, date: { $gte: today }, status: { $ne: 'cancelled' } })
        .sort({ date: 1 })
        .limit(6)
        .select(EVENT_CARD_FIELDS),
      Event.find({ organization, date: { $lt: today } })
        .sort({ date: -1 })
        .limit(6)
        .select(EVENT_CARD_FIELDS),
      Registration.find({ organization })
        .sort({ createdAt: -1 })
        .limit(8)
        .select('registrationId name email ticket createdAt event')
        .populate('event', 'name'),
    ]);

  res.json({
    stats: { totalEvents, activeEvents, totalRegistrations },
    upcomingEvents,
    pastEvents,
    recentRegistrations,
  });
});

module.exports = { getDashboard };
