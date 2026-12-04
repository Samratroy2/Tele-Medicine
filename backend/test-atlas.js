
const mongoose = require("mongoose");

async function testAtlas() {
  try {
    const uri = process.env.ATLAS_URI;

    if (!uri) {
      throw new Error("ATLAS_URI is not configured.");
    }

    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
    });

    await mongoose.connection.db.admin().command({ ping: 1 });

    console.log("SUCCESS: Connected to MongoDB Atlas!");
    console.log("Database:", mongoose.connection.name);
    console.log("Connection state:", mongoose.connection.readyState);
  } catch (error) {
    console.error("Atlas connection failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

testAtlas();
