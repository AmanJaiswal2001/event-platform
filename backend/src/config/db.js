const mongoose = require('mongoose');
const env = require('./env');

/**
 * Connects to MongoDB. In development, if MONGO_URI is empty we start a
 * throw-away in-memory MongoDB so the project runs with zero setup.
 */
async function connectDB() {
  let uri = env.mongoUri;

  if (!uri) {
    if (env.nodeEnv === 'production') {
      throw new Error('MONGO_URI is required in production');
    }
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const memoryServer = await MongoMemoryServer.create({ instance: { launchTimeout: 60000 } });
    uri = memoryServer.getUri();
    console.warn('[db] MONGO_URI not set - using in-memory MongoDB (data is lost on restart)');
  }

  await mongoose.connect(uri);
  console.log('[db] connected');
}

module.exports = connectDB;
