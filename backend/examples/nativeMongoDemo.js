import 'dotenv/config';
import path from 'path';
import { fileURLToPath } from 'url';
import { MongoClient } from 'mongodb';
import { env, sanitizeSecretText } from '../config/env.js';

const DEMO_COLLECTION_NAME = 'native_driver_demo';

/**
 * Module 8 (CS210): Practical Native MongoDB Driver Demonstration.
 *
 * Uses the official `mongodb` package directly against the same MongoDB Atlas
 * cluster and `parkgrid` database, inside a separate collection so existing
 * Mongoose application collections remain untouched.
 *
 * Difference vs. Mongoose:
 * - Native MongoDB Driver (`mongodb`): Low-level, schema-less API operating
 *   directly on raw BSON documents and collections via MongoClient.
 * - Mongoose (`mongoose`): Object Data Modeling (ODM) layer built on top of
 *   the native driver that adds schemas, validation, type casting, middleware
 *   hooks, populate references, and typed Models for live application routes.
 */
export async function runNativeMongoDemo() {
  if (!env.mongoUri) {
    const err = new Error(
      'MONGODB_URI is not configured in environment variables. Cannot run Native MongoDB Driver demo.'
    );
    err.statusCode = 503;
    throw err;
  }

  const client = new MongoClient(env.mongoUri, {
    serverSelectionTimeoutMS: 6000,
  });

  try {
    await client.connect();
    const db = client.db(env.mongoDbName);
    const collection = db.collection(DEMO_COLLECTION_NAME);

    const demoTag = 'CS210-NATIVE-' + Date.now();
    const newDocument = {
      tag: demoTag,
      title: 'ParkGrid Native MongoDB Driver Demo Record',
      module: 'CS210 Module 8',
      status: 'Created',
      driver: 'mongodb',
      createdAt: new Date(),
    };

    // 1. CREATE (insertOne)
    const insertResult = await collection.insertOne(newDocument);
    const insertedId = insertResult.insertedId;

    // 2. READ (findOne)
    const foundBeforeUpdate = await collection.findOne({ _id: insertedId });

    // 3. UPDATE (updateOne)
    const updateResult = await collection.updateOne(
      { _id: insertedId },
      {
        $set: {
          status: 'Updated',
          notes: 'Updated via native MongoClient.collection().updateOne()',
          updatedAt: new Date(),
        },
      }
    );
    const foundAfterUpdate = await collection.findOne({ _id: insertedId });

    // 4. DELETE (deleteOne) — clean up demo record automatically
    const deleteResult = await collection.deleteOne({ _id: insertedId });

    return {
      database: db.databaseName,
      collection: DEMO_COLLECTION_NAME,
      operations: {
        insertOne: {
          acknowledged: insertResult.acknowledged,
          insertedId: insertedId.toString(),
        },
        findOne: foundBeforeUpdate
          ? {
              tag: foundBeforeUpdate.tag,
              status: foundBeforeUpdate.status,
              module: foundBeforeUpdate.module,
            }
          : null,
        updateOne: {
          matchedCount: updateResult.matchedCount,
          modifiedCount: updateResult.modifiedCount,
          updatedStatus: foundAfterUpdate ? foundAfterUpdate.status : null,
        },
        deleteOne: {
          acknowledged: deleteResult.acknowledged,
          deletedCount: deleteResult.deletedCount,
        },
      },
      executedAt: new Date().toISOString(),
    };
  } catch (err) {
    const safeMsg = sanitizeSecretText(err instanceof Error ? err.message : String(err));
    const wrapped = new Error('Native MongoDB Driver demo failed: ' + safeMsg);
    wrapped.statusCode = err && typeof err.statusCode === 'number' ? err.statusCode : 500;
    throw wrapped;
  } finally {
    // Always close the MongoClient connection cleanly
    await client.close();
  }
}

const currentFile = fileURLToPath(import.meta.url);
const executedFile = process.argv[1] ? path.resolve(process.argv[1]) : '';

if (currentFile === executedFile) {
  runNativeMongoDemo()
    .then((result) => {
      console.log('[NativeMongoDemo] Completed successfully:');
      console.log(JSON.stringify(result, null, 2));
    })
    .catch((err) => {
      console.error('[NativeMongoDemo] Error:', err.message);
      process.exit(1);
    });
}
