
const express = require("express");
const fs = require("fs");
const path = require("path");

const router = express.Router();

const User = require("../models/User");
const { auth, requireRole } = require("../middleware/auth");

const dummyPatientFile = path.join(
  __dirname,
  "../data/dummyPatientData.json"
);

// Read existing JSON patient profiles
const readPatients = () => {
  if (!fs.existsSync(dummyPatientFile)) return [];

  const data = JSON.parse(
    fs.readFileSync(dummyPatientFile, "utf8")
  );

  return Array.isArray(data) ? data : [];
};

// Basic information for the directory
const safePatientSummary = (patient) => ({
  userId: patient.userId,
  name: patient.name || "N/A",
  age: patient.age ?? null,
  location: patient.location || "",
  image: patient.image || "",
});

// Additional information for the protected details page
const safePatientDetails = (patient) => ({
  ...safePatientSummary(patient),
  email: patient.email || "",
  role: "patient",
  contact: patient.contact || "",
  medicalHistory: Array.isArray(patient.medicalHistory)
    ? patient.medicalHistory
    : [],
});

// GET ALL PATIENTS
// Only authenticated doctors and administrators
router.get(
  "/",
  auth,
  requireRole("admin", "doctor"),
  async (req, res) => {
    try {
      const jsonPatients = readPatients();

      const databasePatients = await User.find({
        role: "patient",
      })
        .select(
          "userId name email age location contact image medicalHistory"
        )
        .lean();

      // MongoDB accounts take priority over duplicate JSON profiles
      const databaseUserIds = new Set(
        databasePatients.map((patient) => patient.userId)
      );

      const safeDatabasePatients = databasePatients.map(
        safePatientSummary
      );

      const safeJsonPatients = jsonPatients
        .filter(
          (patient) => !databaseUserIds.has(patient.userId)
        )
        .map(safePatientSummary);

      res.json([
        ...safeDatabasePatients,
        ...safeJsonPatients,
      ]);
    } catch (error) {
      console.error("Get patients error:", error.message);

      res.status(500).json({
        message: "Unable to retrieve patients.",
      });
    }
  }
);

// GET INDIVIDUAL PATIENT
// Only authenticated doctors and administrators
router.get(
  "/:id",
  auth,
  requireRole("admin", "doctor"),
  async (req, res) => {
    try {
      const databasePatient = await User.findOne({
        userId: req.params.id,
        role: "patient",
      })
        .select(
          "userId name email age location contact image medicalHistory"
        )
        .lean();

      if (databasePatient) {
        return res.json(
          safePatientDetails(databasePatient)
        );
      }

      const jsonPatient = readPatients().find(
        (patient) => patient.userId === req.params.id
      );

      if (!jsonPatient) {
        return res.status(404).json({
          message: "Patient not found.",
        });
      }

      res.json(safePatientDetails(jsonPatient));
    } catch (error) {
      console.error("Get patient details error:", error.message);

      res.status(500).json({
        message: "Unable to retrieve patient details.",
      });
    }
  }
);

module.exports = router;
