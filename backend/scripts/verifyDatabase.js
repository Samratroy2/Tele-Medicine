require("dotenv").config();

const mongoose = require("mongoose");
const User = require("../models/User");
const Appointment = require("../models/Appointment");

async function verifyDatabase() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("Database:", mongoose.connection.name);
    console.log("Existing users:", await User.countDocuments());
    console.log("Existing appointments:", await Appointment.countDocuments());

    const roles = await User.aggregate([
      {
        $group: {
          _id: "$role",
          count: { $sum: 1 }
        }
      }
    ]);

    console.log("User roles:", roles);

    const demoEmails = [
      "admin@demo.telemedicine.test",
      "doctor@demo.telemedicine.test",
      "patient@demo.telemedicine.test",
      "pharmacist@demo.telemedicine.test"
    ];

    console.log(
      "Existing demo accounts:",
      await User.countDocuments({
        email: { $in: demoEmails }
      })
    );

  } catch (error) {
    console.error("Database check failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

verifyDatabase();

