
const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const User = require("../models/User");
const { auth } = require("../middleware/auth");

const {
  saveProfileImage,
  deleteProfileImage,
  isValidProfileImageId,
} = require("../utils/profileImageStorage");

// Existing JSON files
const doctorFile = path.join(__dirname, "../data/dummyDoctorData.json");
const patientFile = path.join(__dirname, "../data/dummyPatientData.json");
const pharmacistFile = path.join(__dirname, "../data/dummyPharmacistData.json");

// JSON helpers
const readFile = (file) => {
  if (!fs.existsSync(file)) return [];

  const data = JSON.parse(fs.readFileSync(file, "utf8"));
  return Array.isArray(data) ? data : [];
};

const writeFile = (file, data) => {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
};

const getFileByRole = (role) => {
  switch (role) {
    case "doctor":
      return doctorFile;
    case "patient":
      return patientFile;
    case "pharmacist":
      return pharmacistFile;
    default:
      return null;
  }
};

// Image upload configuration - MongoDB GridFS
const allowedImageTypes = {
  "image/jpeg": true,
  "image/png": true,
  "image/webp": true,
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 2 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    if (!allowedImageTypes[file.mimetype]) {
      return cb(
        new Error("Only JPG, PNG and WEBP images are allowed.")
      );
    }

    cb(null, true);
  },
});

// Convert comma-separated values or arrays into safe arrays
const parseArray = (value) => {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }

  if (typeof value === "string") {
    return value.split(",").map((item) => item.trim()).filter(Boolean);
  }

  return undefined;
};

// Safe response: never include password
const getSafeUser = (user) => {
  const safeUser = user.toObject
    ? user.toObject()
    : { ...user };

  delete safeUser.password;

  return safeUser;
};

// -------------------- GET CURRENT USER --------------------
router.get("/me", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select("-password")
      .lean();

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    return res.json(user);
  } catch (error) {
    console.error("Get current user error:", error.message);

    return res.status(500).json({
      message: "Unable to retrieve profile.",
    });
  }
});

// -------------------- UPDATE CURRENT USER --------------------
router.put("/me", auth, upload.single("image"), async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // Common fields available to all roles
    const commonFields = [
      "name",
      "email",
      "contact",
      "location",
    ];

    // Role-specific fields
    const roleFields = {
      patient: ["age", "medicalHistory"],
      doctor: ["specialization", "experience", "availability"],
      pharmacist: ["pharmacyName", "medicines"],
      admin: [],
    };

    const allowedFields = [
      ...commonFields,
      ...(roleFields[user.role] || []),
    ];

    for (const field of allowedFields) {
      if (req.body[field] === undefined) continue;

      if (field === "email") {
        user.email = String(req.body.email).trim().toLowerCase();
      } else if (field === "age" || field === "experience") {
        const value = Number(req.body[field]);

        if (!Number.isFinite(value) || value < 0) {
          return res.status(400).json({
            message: `Invalid ${field}.`,
          });
        }

        user[field] = value;
      } else if (
        field === "medicalHistory" ||
        field === "medicines" ||
        field === "availability"
      ) {
        const parsed = parseArray(req.body[field]);

        if (parsed !== undefined) {
          user[field] = parsed;
        }
      } else {
        user[field] = String(req.body[field]).trim();
      }
    }

    // Upload new profile image to GridFS
    const previousImage = user.image;
    let newImageId = null;

    if (req.file) {
      newImageId = await saveProfileImage(req.file, user.userId);
      user.image = newImageId;
    }

    // Save updated user
    await user.save();

    // Delete previous GridFS image only after successful save
    if (
      newImageId &&
      previousImage &&
      isValidProfileImageId(previousImage)
    ) {
      try {
        await deleteProfileImage(previousImage);
      } catch (deleteError) {
        console.error(
          "Previous profile image cleanup failed:",
          deleteError.message
        );
      }
    }

    // Synchronize existing JSON profile data
    const jsonFile = getFileByRole(user.role);

    if (jsonFile) {
      const usersJSON = readFile(jsonFile);

      const index = usersJSON.findIndex(
        (item) => item.userId === user.userId
      );

      const existingProfile =
        index === -1 ? {} : usersJSON[index];

      const updatedProfile = {
        ...existingProfile,
        name: user.name,
        email: user.email,
        contact: user.contact,
        location: user.location,
        age: user.age,
        specialization: user.specialization,
        experience: user.experience,
        pharmacyName: user.pharmacyName,
        medicalHistory: user.medicalHistory,
        medicines: user.medicines,
        availability: user.availability,
        image: user.image,
      };

      // Never synchronize password hashes into JSON profiles
      delete updatedProfile.password;

      if (index === -1) {
        usersJSON.push(updatedProfile);
      } else {
        usersJSON[index] = updatedProfile;
      }

      writeFile(jsonFile, usersJSON);
    }

    // Return only safe profile information
    return res.json(getSafeUser(user));
  } catch (error) {
    console.error("Update profile error:", error.message);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "This email address is already registered.",
      });
    }

    return res.status(500).json({
      message: "Unable to update profile.",
    });
  }
});

module.exports = router;
