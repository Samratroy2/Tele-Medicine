require("dotenv").config();

const mongoose = require("mongoose");
const User = require("../models/User");

async function inspect() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const doctors = await User.find({ role: "doctor" }).lean();

    const fields = [
      "name",
      "email",
      "specialization",
      "experience",
      "availability",
      "location",
      "contact",
      "image"
    ];

    console.log("\n--- DOCTOR PROFILE COMPLETENESS ---");
    console.log("Total MongoDB doctors:", doctors.length);

    for (const field of fields) {
      const complete = doctors.filter((doctor) => {
        const value = doctor[field];

        if (Array.isArray(value)) return value.length > 0;
        if (typeof value === "number") return true;

        return Boolean(value && String(value).trim());
      }).length;

      console.log(`${field}: ${complete}/${doctors.length} populated`);
    }

    console.log(
      "Doctors with complete basic profiles:",
      doctors.filter((doctor) =>
        ["name", "email", "specialization", "location"].every(
          (field) => Boolean(doctor[field] && String(doctor[field]).trim())
        )
      ).length
    );

  } catch (error) {
    console.error("Inspection failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

inspect();
