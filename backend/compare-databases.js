const mongoose = require("mongoose");

const User = require("./models/User");
const Appointment = require("./models/appointment");

async function inspectDatabase(label, uri) {
  const connection = await mongoose.createConnection(uri, {
    serverSelectionTimeoutMS: 15000,
  }).asPromise();

  try {
    const UserModel = connection.model("User", User.schema);
    const AppointmentModel = connection.model(
      "Appointment",
      Appointment.schema
    );

    const result = {
      database: connection.name,
      users: await UserModel.countDocuments(),
      appointments: await AppointmentModel.countDocuments(),
      doctors: await UserModel.countDocuments({ role: "doctor" }),
      patients: await UserModel.countDocuments({ role: "patient" }),
      pharmacists: await UserModel.countDocuments({ role: "pharmacist" }),
    };

    console.log(`\n--- ${label} ---`);
    console.log("Database:", result.database);
    console.log("Users:", result.users);
    console.log("Appointments:", result.appointments);
    console.log("Doctors:", result.doctors);
    console.log("Patients:", result.patients);
    console.log("Pharmacists:", result.pharmacists);

    return result;
  } finally {
    await connection.close();
  }
}

async function main() {
  require("dotenv").config({
    path: require("path").join(__dirname, ".env"),
  });

  const localUri = process.env.MONGO_URI;
  const atlasUri = process.env.ATLAS_URI;

  if (!localUri || !atlasUri) {
    throw new Error(
      "Both MONGO_URI and ATLAS_URI must be configured."
    );
  }

  const local = await inspectDatabase("LOCAL MONGODB", localUri);
  const atlas = await inspectDatabase("MONGODB ATLAS", atlasUri);

  console.log("\n--- COMPARISON ---");
  console.log("Local users:", local.users);
  console.log("Atlas users:", atlas.users);
  console.log("Local appointments:", local.appointments);
  console.log("Atlas appointments:", atlas.appointments);

  console.log("\nInspection completed. No records were modified.");
}

main().catch(error => {
  console.error("\nInspection failed:", error.message);
  process.exitCode = 1;
});
