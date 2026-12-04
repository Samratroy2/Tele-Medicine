
const mongoose = require("mongoose");
const path = require("path");

require("dotenv").config({
  path: path.join(__dirname, ".env"),
});

async function inspectDatabase(label, uri, dbName) {
  try {
    await mongoose.connect(uri, {
      ...(dbName ? { dbName } : {}),
      serverSelectionTimeoutMS: 10000,
    });

    const db = mongoose.connection.db;
    const collections = await db.listCollections().toArray();

    console.log(`\n--- ${label} ---`);
    console.log("Database:", db.databaseName);

    if (collections.length === 0) {
      console.log("No collections found.");
    }

    for (const collection of collections) {
      const count = await db
        .collection(collection.name)
        .countDocuments();

      console.log(`${collection.name}: ${count} records`);
    }
  } finally {
    await mongoose.disconnect();
  }
}

async function main() {
  if (!process.env.MONGO_URI) {
    throw new Error("Local MONGO_URI is missing.");
  }

  if (!process.env.ATLAS_URI) {
    throw new Error("Atlas ATLAS_URI is missing.");
  }

  await inspectDatabase(
    "LOCAL MONGODB",
    process.env.MONGO_URI
  );

  await inspectDatabase(
    "MONGODB ATLAS TARGET",
    process.env.ATLAS_URI,
    "telemedicine"
  );
}

main().catch(error => {
  console.error("Inspection failed:", error.message);
  process.exitCode = 1;
});
