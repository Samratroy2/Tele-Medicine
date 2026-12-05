
const express = require("express");
const path = require("path");
const fs = require("fs");

const router = express.Router();
const User = require("../models/User");

const defaultImage =
  "/uploads/smiling-medical-doctor-woman-stethoscope-isolated-over-white-background-35552912.webp";

// Keep GridFS image IDs unchanged.
// Check only legacy static image paths against the filesystem.
const ensureImage = (imagePath) => {
  if (!imagePath) return defaultImage;

  // MongoDB GridFS ObjectId
  if (/^[a-f\d]{24}$/i.test(String(imagePath))) {
    return imagePath;
  }

  // External image URL
  if (/^https?:\/\//i.test(String(imagePath))) {
    return imagePath;
  }

  // Legacy static image path
  const normalizedPath = String(imagePath).replace(/^\/+/, "");

  const fullPath = path.resolve(__dirname, "..", normalizedPath);
  const uploadsPath = path.resolve(__dirname, "..", "uploads");

  // Only allow files inside backend/uploads
  if (
    fullPath.startsWith(uploadsPath + path.sep) &&
    fs.existsSync(fullPath)
  ) {
    return imagePath;
  }

  return defaultImage;
};

// Explicit allowlist: never return medicalHistory, medicines,
// passwords, or other private account fields.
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

// Only approved doctors are publicly visible
const approvedDoctorFilter = {
  role: "doctor",
  status: "approved",
};

// GET ALL APPROVED DOCTORS
router.get("/", async (req, res) => {
  try {
    const doctors = await User.find(approvedDoctorFilter)
      .select(
        "userId name email specialization experience availability location contact image rating patientsServed"
      )
      .lean();

    res.json(doctors.map(publicDatabaseDoctor));
  } catch (error) {
    console.error("Get doctors error:", error.message);

    res.status(500).json({
      message: "Unable to retrieve doctors.",
    });
  }
});

// GET APPROVED DOCTOR BY USER ID
router.get("/:id", async (req, res) => {
  try {
    const doctor = await User.findOne({
      ...approvedDoctorFilter,
      userId: req.params.id,
    })
      .select(
        "userId name email specialization experience availability location contact image rating patientsServed"
      )
      .lean();

    if (!doctor) {
      return res.status(404).json({
        message: "Doctor not found.",
      });
    }

    return res.json(publicDatabaseDoctor(doctor));
  } catch (error) {
    console.error("Get doctor profile error:", error.message);

    res.status(500).json({
      message: "Unable to retrieve doctor profile.",
    });
  }
});

module.exports = router;
