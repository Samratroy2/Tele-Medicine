require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

const accounts = [
  ["admin@demo.telemedicine.test", "admin", "demo_admin"],
  ["doctor@demo.telemedicine.test", "doctor", "demo_doctor"],
  ["patient@demo.telemedicine.test", "patient", "demo_patient"],
  ["pharmacist@demo.telemedicine.test", "pharmacist", "demo_pharmacist"],
];

async function updatePasswords() {
  const password = process.env.DEMO_ACCOUNT_PASSWORD;

  if (!password || password.length < 16) {
    throw new Error("DEMO_ACCOUNT_PASSWORD must contain at least 16 characters.");
  }

  await mongoose.connect(process.env.MONGO_URI);

  const hashedPassword = await bcrypt.hash(password, 10);

  for (const [email, role, userId] of accounts) {
    const result = await User.updateOne(
      { email, role, userId },
      { $set: { password: hashedPassword } }
    );

    if (result.matchedCount !== 1) {
      throw new Error(`Could not safely update demo account: ${role}`);
    }

    console.log(`Updated password: ${role}`);
  }

  console.log("All four demo passwords updated.");
}

updatePasswords()
  .catch((error) => {
    console.error("Password update failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
