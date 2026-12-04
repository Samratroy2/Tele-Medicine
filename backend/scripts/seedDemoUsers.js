
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

const demoPassword = process.env.DEMO_ACCOUNT_PASSWORD;

const demoUsers = [
  {
    name: "Demo Administrator",
    email: "admin@demo.telemedicine.test",
    role: "admin",
    userId: "demo_admin",
    gender: "other",
    image: "",
  },
  {
    name: "Demo Doctor",
    email: "doctor@demo.telemedicine.test",
    role: "doctor",
    userId: "demo_doctor",
    gender: "other",
    specialization: "General Medicine",
    experience: 5,
    patientsServed: 0,
    rating: 4.5,
    availability: [],
    image: "",
  },
  {
    name: "Demo Patient",
    email: "patient@demo.telemedicine.test",
    role: "patient",
    userId: "demo_patient",
    gender: "other",
    age: 25,
    medicalHistory: [],
    image: "",
  },
  {
    name: "Demo Pharmacist",
    email: "pharmacist@demo.telemedicine.test",
    role: "pharmacist",
    userId: "demo_pharmacist",
    gender: "other",
    pharmacyName: "Demo Pharmacy",
    medicines: [],
    image: "",
  },
];

async function seedDemoUsers() {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing from .env");
    }

    if (!demoPassword || demoPassword.length < 12) {
      throw new Error(
        "Set DEMO_ACCOUNT_PASSWORD in .env to at least 12 characters."
      );
    }

    await mongoose.connect(process.env.MONGO_URI);

    console.log("Connected to MongoDB.");

    const hashedPassword = await bcrypt.hash(demoPassword, 12);

    for (const demoUser of demoUsers) {
      const existingUser = await User.findOne({
        email: demoUser.email,
      });

      if (existingUser) {
        if (existingUser.role !== demoUser.role) {
          throw new Error(
            `Role conflict for ${demoUser.email}. No changes made to that account.`
          );
        }

        console.log(
          `SKIPPED: ${demoUser.email} already exists.`
        );

        continue;
      }

      const existingUserId = await User.findOne({
        userId: demoUser.userId,
      });

      if (existingUserId) {
        throw new Error(
          `User ID conflict: ${demoUser.userId}.`
        );
      }

      const newUser = new User({
        ...demoUser,
        password: hashedPassword,
      });

      await newUser.save();

      console.log(
        `CREATED: ${demoUser.email} (${demoUser.role})`
      );
    }

    console.log("\nDemo account seeding completed.");
  } catch (error) {
    console.error("\nSeeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedDemoUsers();
