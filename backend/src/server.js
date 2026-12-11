const env = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');
const { seedDemoData } = require('./seed');

async function start() {
  await connectDB();

  // The in-memory dev database starts empty, so fill it with demo data
  if (!env.mongoUri) await seedDemoData();

  app.listen(env.port, () => console.log(`[api] running on http://localhost:${env.port}`));
}

start().catch((err) => {
  console.error('[api] failed to start:', err);
  process.exit(1);
});
