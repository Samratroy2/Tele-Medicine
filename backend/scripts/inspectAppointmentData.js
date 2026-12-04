require("dotenv").config();

const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");
const User = require("../models/User");

async function inspect() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const appointments = await Appointment.find().lean();

    console.log("Database:", mongoose.connection.name);
    console.log("MongoDB appointments:", appointments.length);

    const statusCounts = {};

    for (const appointment of appointments) {
      const status = appointment.status || "unknown";
      statusCounts[status] = (statusCounts[status] || 0) + 1;
    }

    console.log("Appointment statuses:", statusCounts);

    if (appointments.length > 0) {
      console.log(
        "Appointment fields:",
        Object.keys(appointments[0])
      );
    }

    let validDoctorLinks = 0;
    let validPatientLinks = 0;

    for (const appointment of appointments) {
      const doctor = await User.findOne({
        userId: appointment.doctorId,
        role: "doctor"
      }).select("_id");

      const patient = await User.findOne({
        userId: appointment.patientId,
        role: "patient"
      }).select("_id");

      if (doctor) validDoctorLinks++;
      if (patient) validPatientLinks++;
    }

    console.log("Appointments linked to existing doctors:", validDoctorLinks);
    console.log("Appointments linked to existing patients:", validPatientLinks);

    const doctorFile = require("path").join(
      __dirname,
      "../data/dummyDoctorData.json"
    );

    const fs = require("fs");

    const doctors = fs.existsSync(doctorFile)
      ? JSON.parse(fs.readFileSync(doctorFile, "utf8"))
      : [];

    console.log("Doctor records in JSON:", doctors.length);

  } catch (error) {
    console.error("Inspection failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

inspect();
