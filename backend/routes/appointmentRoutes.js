
const express = require("express");
const router = express.Router();

const mongoose = require("mongoose");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { Readable } = require("stream");

const Appointment = require("../models/appointment");
const User = require("../models/User");
const { auth, requireRole } = require("../middleware/auth");

// Legacy local storage support for existing prescription records.
const legacyDir = path.join(
  __dirname,
  "../private_uploads/prescriptions"
);

const allowedTypes = {
  ".pdf": ["application/pdf"],
  ".jpg": ["image/jpeg"],
  ".jpeg": ["image/jpeg"],
  ".png": ["image/png"],
};

// GridFS bucket. Files are stored in:
// prescriptions.files
// prescriptions.chunks
const getBucket = () => {
  if (!mongoose.connection.db) {
    throw new Error("MongoDB is not connected.");
  }

  return new mongoose.mongo.GridFSBucket(
    mongoose.connection.db,
    { bucketName: "prescriptions" }
  );
};

// Store uploads temporarily in memory before sending to GridFS.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const validMimeTypes = allowedTypes[extension];

    if (!validMimeTypes || !validMimeTypes.includes(file.mimetype)) {
      return cb(
        new Error("Only PDF, JPG and PNG files are allowed.")
      );
    }

    cb(null, true);
  },
});

const normalizeId = (value) =>
  String(value || "").trim().toLowerCase();

const isGridFSId = (value) =>
  mongoose.Types.ObjectId.isValid(value) &&
  String(value).length === 24;

// Upload a buffer to MongoDB GridFS.
const savePrescription = (file, appointmentId) => {
  return new Promise((resolve, reject) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const filename = `${new mongoose.Types.ObjectId()}${extension}`;

    const bucket = getBucket();

    const uploadStream = bucket.openUploadStream(filename, {
      contentType: file.mimetype,
      metadata: {
        appointmentId: String(appointmentId || ""),
        uploadedAt: new Date(),
      },
    });

    uploadStream.on("error", reject);

    uploadStream.on("finish", () => {
      resolve(uploadStream.id.toString());
    });

    Readable.from(file.buffer).pipe(uploadStream);
  });
};

// Delete a GridFS file.
const deleteGridFSFile = async (fileId) => {
  if (!isGridFSId(fileId)) return;

  await getBucket().delete(
    new mongoose.Types.ObjectId(fileId)
  );
};

// Delete either a GridFS file or a legacy local file.
const deletePrescription = async (fileReference) => {
  if (!fileReference) return;

  if (isGridFSId(fileReference)) {
    await deleteGridFSFile(fileReference);
    return;
  }

  const filename = path.basename(fileReference);
  const filePath = path.join(legacyDir, filename);

  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
};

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
router.post(
  "/",
  auth,
  requireRole("patient"),
  upload.single("prescriptionFile"),
  async (req, res) => {
    let uploadedFileId = null;

    try {
      const { doctorId, date, time } = req.body;

      if (!doctorId || !date || !time) {
        return res.status(400).json({
          message: "Doctor, date and time are required.",
        });
      }

      const doctor = await User.findOne({
        userId: doctorId,
        role: "doctor",
      }).select("userId name email");

      if (!doctor) {
        return res.status(404).json({
          message: "Selected doctor was not found.",
        });
      }

      if (req.file) {
        uploadedFileId = await savePrescription(req.file);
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
        prescription: uploadedFileId,
      });

      await appointment.save();

      res.status(201).json({
        message: "Appointment request sent successfully.",
        appointment: toClientAppointment(appointment),
      });
    } catch (error) {
      if (uploadedFileId) {
        try {
          await deleteGridFSFile(uploadedFileId);
        } catch (cleanupError) {
          console.error("File cleanup error:", cleanupError.message);
        }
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
    let uploadedFileId = null;

    try {
      if (!req.file) {
        return res.status(400).json({
          message: "Please select a valid prescription file.",
        });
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
          message: "You cannot upload a prescription for this appointment.",
        });
      }

      if (appointment.status !== "approved") {
        return res.status(409).json({
          message: "Prescriptions can only be uploaded for approved appointments.",
        });
      }

      uploadedFileId = await savePrescription(
        req.file,
        appointment._id
      );

      const oldFile = appointment.prescription;

      appointment.prescription = uploadedFileId;
      await appointment.save();

      // Delete the previous file only after saving the new reference.
      if (oldFile) {
        try {
          await deletePrescription(oldFile);
        } catch (deleteError) {
          console.error(
            "Old prescription cleanup error:",
            deleteError.message
          );
        }
      }

      res.json({
        message: "Prescription uploaded successfully.",
        appointment: toClientAppointment(appointment),
      });
    } catch (error) {
      if (uploadedFileId) {
        try {
          await deleteGridFSFile(uploadedFileId);
        } catch (cleanupError) {
          console.error("File cleanup error:", cleanupError.message);
        }
      }

      console.error("Prescription upload error:", error.message);

      res.status(500).json({
        message: "Unable to upload prescription.",
      });
    }
  }
);

// ---------------- SECURE PRESCRIPTION DOWNLOAD ----------------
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

      const fileReference = appointment.prescription;

      // Backward compatibility for files stored on the old local disk.
      if (!isGridFSId(fileReference)) {
        const filename = path.basename(fileReference);
        const filePath = path.join(legacyDir, filename);

        if (!fs.existsSync(filePath)) {
          return res.status(404).json({
            message: "Prescription file is unavailable.",
          });
        }

        res.setHeader("Cache-Control", "private, no-store");
        res.setHeader("X-Content-Type-Options", "nosniff");

        return res.download(filePath);
      }

      const bucket = getBucket();
      const fileId = new mongoose.Types.ObjectId(fileReference);

      const files = await bucket.find({ _id: fileId }).toArray();

      if (!files.length) {
        return res.status(404).json({
          message: "Prescription file is unavailable.",
        });
      }

      const file = files[0];
      const safeFilename = path.basename(file.filename);

      res.setHeader(
        "Content-Type",
        file.contentType || "application/octet-stream"
      );
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${safeFilename}"`
      );
      res.setHeader("Cache-Control", "private, no-store");
      res.setHeader("X-Content-Type-Options", "nosniff");

      const downloadStream = bucket.openDownloadStream(fileId);

      downloadStream.on("error", (error) => {
        console.error("GridFS download error:", error.message);

        if (!res.headersSent) {
          res.status(500).json({
            message: "Unable to retrieve prescription.",
          });
        } else {
          res.destroy(error);
        }
      });

      downloadStream.pipe(res);
    } catch (error) {
      console.error("Prescription view error:", error.message);

      if (!res.headersSent) {
        res.status(500).json({
          message: "Unable to retrieve prescription.",
        });
      }
    }
  }
);

module.exports = router;

