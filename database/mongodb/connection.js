import mongoose from 'mongoose';
import { env, sanitizeSecretText } from '../../backend/config/env.js';
import { ParkingSlot, PricingConfig } from '../../backend/models/index.js';

let dbConnected = false;
let dbLastError = null;
let connectingPromise = null;

export function isDbConnected() {
  return dbConnected && mongoose.connection.readyState === 1;
}

export function getDbError() {
  return dbLastError;
}

export function getDatabaseName() {
  if (mongoose.connection && mongoose.connection.name) {
    return mongoose.connection.name;
  }
  return env.mongoDbName;
}

async function seedFacilityBaseline() {
  const slotCount = await ParkingSlot.countDocuments();
  if (slotCount === 0) {
    const initialSlots = [
      { slotNumber: 'B1-01', floor: 'B1', parkingType: 'Car', status: 'Available', hourlyRate: 30 },
      { slotNumber: 'B1-02', floor: 'B1', parkingType: 'Car', status: 'Available', hourlyRate: 30 },
      { slotNumber: 'B1-03', floor: 'B1', parkingType: 'Car', status: 'Available', hourlyRate: 30 },
      { slotNumber: 'B1-04', floor: 'B1', parkingType: 'SUV', status: 'Available', hourlyRate: 40 },
      { slotNumber: 'B1-05', floor: 'B1', parkingType: 'SUV', status: 'Available', hourlyRate: 40 },
      { slotNumber: 'B1-06', floor: 'B1', parkingType: 'EV', status: 'Available', hourlyRate: 50 },
      { slotNumber: 'G-01', floor: 'Ground', parkingType: 'Car', status: 'Available', hourlyRate: 35 },
      { slotNumber: 'G-02', floor: 'Ground', parkingType: 'Car', status: 'Available', hourlyRate: 35 },
      { slotNumber: 'G-03', floor: 'Ground', parkingType: 'EV', status: 'Available', hourlyRate: 50 },
      { slotNumber: 'G-04', floor: 'Ground', parkingType: 'EV', status: 'Available', hourlyRate: 50 },
      { slotNumber: 'G-05', floor: 'Ground', parkingType: 'Bike', status: 'Available', hourlyRate: 15 },
      { slotNumber: 'G-06', floor: 'Ground', parkingType: 'Bike', status: 'Available', hourlyRate: 15 },
      { slotNumber: 'G-07', floor: 'Ground', parkingType: 'Bike', status: 'Available', hourlyRate: 15 },
      { slotNumber: 'G-08', floor: 'Ground', parkingType: 'General', status: 'Available', hourlyRate: 30 },
      { slotNumber: 'L1-01', floor: 'Level 1', parkingType: 'Car', status: 'Available', hourlyRate: 30 },
      { slotNumber: 'L1-02', floor: 'Level 1', parkingType: 'Car', status: 'Available', hourlyRate: 30 },
      { slotNumber: 'L1-03', floor: 'Level 1', parkingType: 'Car', status: 'Available', hourlyRate: 30 },
      { slotNumber: 'L1-04', floor: 'Level 1', parkingType: 'SUV', status: 'Available', hourlyRate: 40 },
      { slotNumber: 'L1-05', floor: 'Level 1', parkingType: 'General', status: 'Available', hourlyRate: 30 },
      { slotNumber: 'L1-06', floor: 'Level 1', parkingType: 'Car', status: 'Maintenance', hourlyRate: 30 },
    ];
    await ParkingSlot.insertMany(initialSlots);
  }

  const pricingExists = await PricingConfig.findOne({ key: 'default' });
  if (!pricingExists) {
    await PricingConfig.create({
      key: 'default',
      firstHourRate: 30,
      additionalHourRate: 20,
      gracePeriodMinutes: 10,
      extraBlockMinutes: 30,
      extraBlockRate: 10,
      currency: 'INR',
      reminderMinutesBefore: 15,
    });
  }
}

export async function connectDatabase() {
  if (isDbConnected()) return true;
  if (connectingPromise) return connectingPromise;

  if (!env.mongoUri) {
    dbConnected = false;
    dbLastError = 'MONGODB_URI is not configured in the server environment.';
    console.warn('[DB] ' + dbLastError);
    return false;
  }

  connectingPromise = (async () => {
    try {
      mongoose.set('strictQuery', true);
      await mongoose.connect(env.mongoUri, {
        dbName: env.mongoDbName,
        serverSelectionTimeoutMS: 6000,
      });
      dbConnected = true;
      dbLastError = null;
      console.log('[DB] Connected to MongoDB Atlas (database: ' + getDatabaseName() + ')');
      await seedFacilityBaseline();
      return true;
    } catch (err) {
      dbConnected = false;
      const rawMessage =
        err instanceof Error ? err.message : 'Failed to connect to MongoDB Atlas';
      dbLastError = sanitizeSecretText(rawMessage);
      console.error('[DB] MongoDB connection error:', dbLastError);
      return false;
    } finally {
      connectingPromise = null;
    }
  })();

  return connectingPromise;
}

mongoose.connection.on('disconnected', () => {
  dbConnected = false;
});

mongoose.connection.on('reconnected', () => {
  dbConnected = true;
  dbLastError = null;
});
