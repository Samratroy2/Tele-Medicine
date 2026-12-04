require("dotenv").config();

const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

const Appointment = require("../models/Appointment");
const User = require("../models/User");

const readJson = (filename) => {
  const file = path.join(__dirname, "../data", filename);
  return fs.existsSync(file)
    ? JSON.parse(fs.readFileSync(file, "utf8"))
    : [];
};

const normalize = (value) =>
  String(value || "").trim().toLowerCase();

async function inspectLinks() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const appointments = await Appointment.find().lean();
    const users = await User.find().select("userId role").lean();

    const doctors = readJson("dummyDoctorData.json");
    const patients = readJson("dummyPatientData.json");

    const mongoDoctorIds = new Set(
      users.filter(u => u.role === "doctor").map(u => normalize(u.userId))
    );

    const mongoPatientIds = new Set(
      users.filter(u => u.role === "patient").map(u => normalize(u.userId))
    );

    const jsonDoctorIds = new Set(
      doctors.map(u => normalize(u.userId))
    );

    const jsonPatientIds = new Set(
      patients.map(u => normalize(u.userId))
    );

    const countMatches = (records, field, ids) =>
      records.filter(a => ids.has(normalize(a[field]))).length;

    console.log("Database:", mongoose.connection.name);
    console.log("Appointments:", appointments.length);
    console.log("MongoDB doctors:", mongoDoctorIds.size);
    console.log("MongoDB patients:", mongoPatientIds.size);
    console.log("JSON doctors:", doctors.length);
    console.log("JSON patients:", patients.length);

    console.log(
      "Appointments matching MongoDB doctor IDs:",
      countMatches(appointments, "doctorId", mongoDoctorIds)
    );

    console.log(
      "Appointments matching JSON doctor IDs:",
      countMatches(appointments, "doctorId", jsonDoctorIds)
    );

    console.log(
      "Appointments matching MongoDB patient IDs:",
      countMatches(appointments, "patientId", mongoPatientIds)
    );

    console.log(
      "Appointments matching JSON patient IDs:",
      countMatches(appointments, "patientId", jsonPatientIds)
    );

  } catch (error) {
    console.error("Inspection failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

inspectLinks();
