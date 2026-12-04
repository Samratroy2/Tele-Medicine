require("dotenv").config();

const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");

async function inspect() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const appointments = await Appointment.find().lean();

    console.log("Total records:", appointments.length);
    console.log(
      "Records with prescription:",
      appointments.filter(a => Boolean(a.prescription)).length
    );
    console.log(
      "Records with meeting link:",
      appointments.filter(a => Boolean(a.meetLink)).length
    );

    console.log(
      "Records with missing doctor ID:",
      appointments.filter(a => !a.doctorId).length
    );

    console.log(
      "Records with missing patient ID:",
      appointments.filter(a => !a.patientId).length
    );

  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

inspect();
