//Testing putting a line here to see if i can get this stupid thing deployed
import mongoose from 'mongoose';
import app from '../backend.js';

// Reuse the MongoDB connection across serverless invocations.
let cached = globalThis.mongoose;

if (!cached) {
  cached = globalThis.mongoose = {
    conn: null,
    promise: null,
  };
}

export default async function handler(req, res) {
  try {
    if (!cached.conn) {
      if (!cached.promise) {
        cached.promise = mongoose
          .connect(process.env.MONGODB_URI)
          .then((connection) => connection)
          .catch((error) => {
            cached.promise = null;
            throw error;
          });
      }

      cached.conn = await cached.promise;
    }

    return app(req, res);
  } catch (error) {
    console.error('Could not connect to MongoDB:', error);
    return res.status(500).send('Unable to connect to the database.');
  }
}
