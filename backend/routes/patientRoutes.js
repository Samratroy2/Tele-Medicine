
const express = require("express");

const router = express.Router();

const User = require("../models/User");
const { auth, requireRole } = require("../middleware/auth");

// Basic information for the patient directory
const safePatientSummary = (patient) => ({
  userId: patient.userId,
  name: patient.name || "N/A",
  age: patient.age ?? null,
  location: patient.location || "",
  image: patient.image || "",
});

// Additional information for the protected patient details page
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
      const databasePatients = await User.find({
        role: "patient",
      })
        .select(
          "userId name email age location contact image medicalHistory"
        )
        .lean();

      const safePatients = databasePatients.map(
        safePatientSummary
      );

      return res.json(safePatients);
    } catch (error) {
      console.error("Get patients error:", error.message);

      return res.status(500).json({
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

      if (!databasePatient) {
        return res.status(404).json({
          message: "Patient not found.",
        });
      }

      return res.json(
        safePatientDetails(databasePatient)
      );
    } catch (error) {
      console.error("Get patient details error:", error.message);

      return res.status(500).json({
        message: "Unable to retrieve patient details.",
      });
    }
  }
);

module.exports = router;
