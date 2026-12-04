const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

require("dotenv").config({ path: path.join(__dirname, ".env") });

const User = require("./models/User");
const Appointment = require("./models/appointment");

const files = [
  { role: "doctor", file: "./data/dummyDoctorData.json" },
  { role: "patient", file: "./data/dummyPatientData.json" },
  { role: "pharmacist", file: "./data/dummyPharmacistData.json" }
];

async function check() {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is not configured in backend/.env");
  }

  await mongoose.connect(process.env.MONGO_URI);

  console.log("\n--- Existing MongoDB data ---");
  console.log("Total users:", await User.countDocuments());
  console.log("Total appointments:", await Appointment.countDocuments());

  for (const role of ["doctor", "patient", "pharmacist"]) {
    console.log(
      `${role} accounts:`,
      await User.countDocuments({ role })
    );
  }

  console.log("\n--- JSON migration comparison ---");

  for (const item of files) {
    const filePath = path.join(__dirname, item.file);
    const records = JSON.parse(fs.readFileSync(filePath, "utf8"));

    let matched = 0;
    let unmatched = 0;
    let roleMismatch = 0;

    for (const record of records) {
      const existing = await User.findOne({
        userId: record.userId
      }).select("role");

      if (!existing) {
        unmatched++;
      } else {
        matched++;
        if (existing.role !== item.role) roleMismatch++;
      }
    }

    console.log(`\n${item.role}:`);
    console.log("JSON records:", records.length);
    console.log("Already in MongoDB:", matched);
    console.log("Not in MongoDB:", unmatched);
    console.log("Role mismatches:", roleMismatch);
  }

  await mongoose.disconnect();
}

check().catch(async error => {
  console.error("Inspection failed:", error.message);
  await mongoose.disconnect().catch(() => {});
  process.exitCode = 1;
});

