
const express = require("express");
const fs = require("fs");
const path = require("path");

const router = express.Router();
const User = require("../models/User");

const dummyDoctorFile = path.join(
  __dirname,
  "../data/dummyDoctorData.json"
);

const defaultImage =
  "/uploads/smiling-medical-doctor-woman-stethoscope-isolated-over-white-background-35552912.webp";

const readDoctors = () => {
  if (!fs.existsSync(dummyDoctorFile)) return [];

  const data = JSON.parse(
    fs.readFileSync(dummyDoctorFile, "utf8")
  );

  return Array.isArray(data) ? data : [];
};

const ensureImage = (imagePath) => {
  if (!imagePath) return defaultImage;

  const fullPath = path.join(__dirname, "..", imagePath);

  return fs.existsSync(fullPath) ? imagePath : defaultImage;
};

// Explicit allowlist: never return medicalHistory, medicines,
// passwords, or other private account fields.
const publicJsonDoctor = (doctor) => ({
  userId: doctor.userId,
  name: doctor.name,
  email: doctor.email,
  specialization: doctor.specialization || "Not specified",
  experience: doctor.experience ?? "Not specified",
  availability: doctor.availability || [],
  location: doctor.location || "Not specified",
  contact: doctor.contact || "",
  image: ensureImage(doctor.image),
  rating: doctor.rating ?? null,
  patientsServed: doctor.patientsServed ?? null,
  canBook: false,
});

const publicDatabaseDoctor = (doctor) => ({
  userId: doctor.userId,
  name: doctor.name,
  email: doctor.email,
  specialization: doctor.specialization || "Not specified",
  experience: doctor.experience ?? "Not specified",
  availability: doctor.availability || [],
  location: doctor.location || "Not specified",
  contact: doctor.contact || "",
  image: ensureImage(doctor.image),
  rating: doctor.rating ?? null,
  patientsServed: doctor.patientsServed ?? null,
  canBook: true,
});

// GET ALL DOCTORS
router.get("/", async (req, res) => {
  try {
    const jsonDoctors = readDoctors().map(publicJsonDoctor);

    const databaseDoctors = await User.find({
      role: "doctor",
      $or: [
        { status: "approved" },
        { status: { $exists: false } },
      ],
    })
      .select(
        "userId name email specialization experience availability location contact image rating patientsServed"
      )
      .lean();

    const bookableDoctors = databaseDoctors.map(
      publicDatabaseDoctor
    );

    res.json([...bookableDoctors, ...jsonDoctors]);
  } catch (error) {
    console.error("Get doctors error:", error.message);

    res.status(500).json({
      message: "Unable to retrieve doctors.",
    });
  }
});

// GET DOCTOR BY USER ID
router.get("/:id", async (req, res) => {
  try {
    const databaseDoctor = await User.findOne({
  userId: req.params.id,
  role: "doctor",
  $or: [
    { status: "approved" },
    { status: { $exists: false } },
  ],
})
      .select(
        "userId name email specialization experience availability location contact image rating patientsServed"
      )
      .lean();

    if (databaseDoctor) {
      return res.json(publicDatabaseDoctor(databaseDoctor));
    }

    const jsonDoctor = readDoctors().find(
      (doctor) => doctor.userId === req.params.id
    );

    if (!jsonDoctor) {
      return res.status(404).json({
        message: "Doctor not found.",
      });
    }

    res.json(publicJsonDoctor(jsonDoctor));
  } catch (error) {
    console.error("Get doctor profile error:", error.message);

    res.status(500).json({
      message: "Unable to retrieve doctor profile.",
    });
  }
});

module.exports = router;
