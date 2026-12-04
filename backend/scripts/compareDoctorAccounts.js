require("dotenv").config();

const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const User = require("../models/User");

async function inspect() {
  try {
    const filePath = path.join(__dirname, "../data/dummyDoctorData.json");

    const jsonDoctors = JSON.parse(fs.readFileSync(filePath, "utf8"));

    if (!Array.isArray(jsonDoctors)) {
      throw new Error("Doctor JSON file is not an array.");
    }

    await mongoose.connect(process.env.MONGO_URI);

    const dbDoctors = await User.find({ role: "doctor" })
      .select("userId")
      .lean();

    const normalize = (value) =>
      String(value || "").trim().toLowerCase();

    const dbIds = new Set(
      dbDoctors.map((doctor) => normalize(doctor.userId))
    );

    const jsonIds = jsonDoctors
      .map((doctor) => normalize(doctor.userId))
      .filter(Boolean);

    const matching = jsonIds.filter((id) => dbIds.has(id));
    const unmatched = jsonIds.filter((id) => !dbIds.has(id));

    const uniqueJsonIds = new Set(jsonIds);

    console.log("\n--- DOCTOR ACCOUNT COMPARISON ---");
    console.log("Doctors in JSON directory:", jsonDoctors.length);
    console.log("Doctors in MongoDB:", dbDoctors.length);
    console.log("JSON records with matching MongoDB accounts:", matching.length);
    console.log("JSON records without matching MongoDB accounts:", unmatched.length);
    console.log("JSON records missing userId:", jsonDoctors.filter(d => !normalize(d.userId)).length);
    console.log("Duplicate userIds in JSON:", jsonIds.length - uniqueJsonIds.size);

    const demoDoctor = dbDoctors.find(
      (doctor) => normalize(doctor.userId) === "demo_doctor"
    );

    console.log("Demo doctor exists in MongoDB:", Boolean(demoDoctor));
    console.log(
      "Demo doctor exists in JSON directory:",
      jsonIds.includes("demo_doctor")
    );

  } catch (error) {
    console.error("Inspection failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

inspect();
