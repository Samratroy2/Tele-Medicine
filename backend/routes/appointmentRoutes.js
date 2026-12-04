
const express = require("express");
const router = express.Router();

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");

const Appointment = require("../models/Appointment");
const User = require("../models/User");
const { auth, requireRole } = require("../middleware/auth");

// Store prescriptions outside the publicly accessible uploads folder.
const prescriptionsDir = path.join(
  __dirname,
  "../private_uploads/prescriptions"
);

fs.mkdirSync(prescriptionsDir, { recursive: true });

const allowedTypes = {
  ".pdf": ["application/pdf"],
  ".jpg": ["image/jpeg"],
  ".jpeg": ["image/jpeg"],
  ".png": ["image/png"],
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, prescriptionsDir);
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    cb(null, `${crypto.randomUUID()}${extension}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const validMimeTypes = allowedTypes[extension];

    if (!validMimeTypes || !validMimeTypes.includes(file.mimetype)) {
      return cb(new Error("Only PDF, JPG and PNG files are allowed."));
    }

    cb(null, true);
  },
});

const normalizeId = (value) =>
  String(value || "").trim().toLowerCase();

const toClientAppointment = (appointment) => {
  const item = appointment.toObject
    ? appointment.toObject()
    : appointment;

  return {
    ...item,
    id: item._id.toString(),
    prescription: item.prescription
      ? `/api/appointments/${item._id}/prescription`
      : "",
  };
};

// ---------------- GET ALL APPOINTMENTS ----------------
// Only administrators can access the complete appointment list.
router.get(
  "/",
  auth,
  requireRole("admin"),
  async (req, res) => {
    try {
      const appointments = await Appointment.find().sort({
        createdAt: -1,
      });

      res.json(appointments.map(toClientAppointment));
    } catch (error) {
      console.error("Get appointments error:", error.message);
      res.status(500).json({
        message: "Unable to retrieve appointments.",
      });
    }
  }
);

// ---------------- DOCTOR APPOINTMENTS ----------------
router.get(
  "/doctor/:doctorId",
  auth,
  requireRole("doctor"),
  async (req, res) => {
    try {
      if (
        normalizeId(req.params.doctorId) !==
        normalizeId(req.user.userId)
      ) {
        return res.status(403).json({
          message: "You can only view your own appointments.",
        });
      }

      const appointments = await Appointment.find({
        doctorId: req.user.userId,
      }).sort({ createdAt: -1 });

      res.json(appointments.map(toClientAppointment));
    } catch (error) {
      console.error("Doctor appointments error:", error.message);
      res.status(500).json({
        message: "Unable to retrieve doctor appointments.",
      });
    }
  }
);

// ---------------- PATIENT APPOINTMENTS ----------------
router.get(
  "/patient/:patientId",
  auth,
  requireRole("patient"),
  async (req, res) => {
    try {
      if (
        normalizeId(req.params.patientId) !==
        normalizeId(req.user.userId)
      ) {
        return res.status(403).json({
          message: "You can only view your own appointments.",
        });
      }

      const appointments = await Appointment.find({
        patientId: req.user.userId,
      }).sort({ createdAt: -1 });

      res.json(appointments.map(toClientAppointment));
    } catch (error) {
      console.error("Patient appointments error:", error.message);
      res.status(500).json({
        message: "Unable to retrieve patient appointments.",
      });
    }
  }
);

// ---------------- CREATE APPOINTMENT ----------------
// Patient identity is taken from the verified JWT, never the request body.
router.post(
  "/",
  auth,
  requireRole("patient"),
  upload.single("prescriptionFile"),
  async (req, res) => {
    try {
      const { doctorId, date, time } = req.body;

      if (!doctorId || !date || !time) {
        if (req.file) fs.unlinkSync(req.file.path);

        return res.status(400).json({
          message: "Doctor, date and time are required.",
        });
      }

      const doctor = await User.findOne({
        userId: doctorId,
        role: "doctor",
      }).select("userId name email");

      if (!doctor) {
        if (req.file) fs.unlinkSync(req.file.path);

        return res.status(404).json({
          message: "Selected doctor was not found.",
        });
      }

      const appointment = new Appointment({
        doctorId: doctor.userId,
        doctorName: doctor.name,
        doctorEmail: doctor.email,

        patientId: req.user.userId,
        patientName: req.user.name,
        patientEmail: req.user.email,

        date,
        time,
        status: "pending",
        meetLink: "",
        prescription: req.file ? req.file.filename : null,
      });

      await appointment.save();

      res.status(201).json({
        message: "Appointment request sent successfully.",
        appointment: toClientAppointment(appointment),
      });
    } catch (error) {
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }

      console.error("Create appointment error:", error.message);

      res.status(500).json({
        message: "Unable to create appointment.",
      });
    }
  }
);

// ---------------- APPROVE / REJECT APPOINTMENT ----------------
router.put(
  "/:id",
  auth,
  requireRole("doctor"),
  async (req, res) => {
    try {
      const { status, meetLink } = req.body;

      if (!["approved", "rejected"].includes(status)) {
        return res.status(400).json({
          message: "Status must be approved or rejected.",
        });
      }

      if (meetLink !== undefined && meetLink !== "") {
        let parsedLink;

        try {
          parsedLink = new URL(meetLink);
        } catch {
          return res.status(400).json({
            message: "Invalid meeting link.",
          });
        }

        if (!["http:", "https:"].includes(parsedLink.protocol)) {
          return res.status(400).json({
            message: "Meeting link must use HTTP or HTTPS.",
          });
        }
      }

      const appointment = await Appointment.findById(req.params.id);

      if (!appointment) {
        return res.status(404).json({
          message: "Appointment not found.",
        });
      }

      if (
        normalizeId(appointment.doctorId) !==
        normalizeId(req.user.userId)
      ) {
        return res.status(403).json({
          message: "You cannot modify another doctor's appointment.",
        });
      }

      if (appointment.status !== "pending") {
        return res.status(409).json({
          message: "This appointment has already been processed.",
        });
      }

      appointment.status = status;

      if (meetLink !== undefined) {
        appointment.meetLink = meetLink;
      }

      await appointment.save();

      res.json(toClientAppointment(appointment));
    } catch (error) {
      console.error("Update appointment error:", error.message);
      res.status(500).json({
        message: "Unable to update appointment.",
      });
    }
  }
);

// ---------------- UPLOAD / REPLACE PRESCRIPTION ----------------
router.post(
  "/:id/prescription",
  auth,
  requireRole("doctor"),
  upload.single("prescription"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          message: "Please select a valid prescription file.",
        });
      }

      const appointment = await Appointment.findById(req.params.id);

      if (!appointment) {
        fs.unlinkSync(req.file.path);

        return res.status(404).json({
          message: "Appointment not found.",
        });
      }

      if (
        normalizeId(appointment.doctorId) !==
        normalizeId(req.user.userId)
      ) {
        fs.unlinkSync(req.file.path);

        return res.status(403).json({
          message: "You cannot upload a prescription for this appointment.",
        });
      }

      if (appointment.status !== "approved") {
        fs.unlinkSync(req.file.path);

        return res.status(409).json({
          message: "Prescriptions can only be uploaded for approved appointments.",
        });
      }

      const oldFile = appointment.prescription;

      appointment.prescription = req.file.filename;
      await appointment.save();

      // Remove the previous file after the new record is saved.
      if (oldFile) {
        const oldPath = path.join(prescriptionsDir, path.basename(oldFile));

        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }

      res.json({
        message: "Prescription uploaded successfully.",
        appointment: toClientAppointment(appointment),
      });
    } catch (error) {
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }

      console.error("Prescription upload error:", error.message);

      res.status(500).json({
        message: "Unable to upload prescription.",
      });
    }
  }
);

// ---------------- SECURE PRESCRIPTION VIEW ----------------
// Only the assigned doctor or appointment-owning patient can access it.
router.get(
  "/:id/prescription",
  auth,
  async (req, res) => {
    try {
      const appointment = await Appointment.findById(req.params.id);

      if (!appointment || !appointment.prescription) {
        return res.status(404).json({
          message: "Prescription not found.",
        });
      }

      const isAssignedDoctor =
        req.user.role === "doctor" &&
        normalizeId(appointment.doctorId) ===
          normalizeId(req.user.userId);

      const isOwningPatient =
        req.user.role === "patient" &&
        normalizeId(appointment.patientId) ===
          normalizeId(req.user.userId);

      if (!isAssignedDoctor && !isOwningPatient) {
        return res.status(403).json({
          message: "You are not allowed to access this prescription.",
        });
      }

      const filename = path.basename(appointment.prescription);
      const filePath = path.join(prescriptionsDir, filename);

      if (!fs.existsSync(filePath)) {
        return res.status(404).json({
          message: "Prescription file is unavailable.",
        });
      }

      res.download(filePath);
    } catch (error) {
      console.error("Prescription view error:", error.message);
      res.status(500).json({
        message: "Unable to retrieve prescription.",
      });
    }
  }
);

module.exports = router;
