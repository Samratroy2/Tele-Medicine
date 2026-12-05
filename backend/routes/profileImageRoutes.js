
const express = require("express");
const router = express.Router();

const User = require("../models/User");
const { auth, requireRole } = require("../middleware/auth");

const {
  getProfileImageBucket,
  isValidProfileImageId,
} = require("../utils/profileImageStorage");

const mongoose = require("mongoose");

// Public images: doctors and pharmacists only
router.get("/public/:id", async (req, res) => {
  try {
    const imageId = req.params.id;

    if (!isValidProfileImageId(imageId)) {
      return res.status(400).json({ message: "Invalid image ID." });
    }

    const bucket = getProfileImageBucket();
    const objectId = new mongoose.Types.ObjectId(imageId);

    const files = await bucket.find({ _id: objectId }).toArray();

    if (!files.length) {
      return res.status(404).json({ message: "Image not found." });
    }

    const file = files[0];

    const owner = await User.findOne({
      userId: file.metadata?.userId,
    }).select("role");

    if (!owner || !["doctor", "pharmacist"].includes(owner.role)) {
      return res.status(403).json({ message: "Access denied." });
    }

    const contentType = file.contentType;

    if (!["image/jpeg", "image/png", "image/webp"].includes(contentType)) {
      return res.status(415).json({ message: "Unsupported image type." });
    }

    res.set("Content-Type", contentType);
    res.set("Cache-Control", "public, max-age=3600");

    return bucket.openDownloadStream(objectId).pipe(res);
  } catch (error) {
    console.error("Public profile image error:", error.message);
    return res.status(500).json({ message: "Unable to retrieve image." });
  }
});

// Private images: owner, admin, or authorized doctor viewing a patient
router.get(
  "/private/:id",
  auth,
  async (req, res) => {
    try {
      const imageId = req.params.id;

      if (!isValidProfileImageId(imageId)) {
        return res.status(400).json({ message: "Invalid image ID." });
      }

      const bucket = getProfileImageBucket();
      const objectId = new mongoose.Types.ObjectId(imageId);

      const files = await bucket.find({ _id: objectId }).toArray();

      if (!files.length) {
        return res.status(404).json({ message: "Image not found." });
      }

      const file = files[0];

      const owner = await User.findOne({
        userId: file.metadata?.userId,
      }).select("_id userId role");

      if (!owner) {
        return res.status(404).json({ message: "Image owner not found." });
      }

      const isOwner = owner._id.equals(req.user._id);
      const isAdmin = req.user.role === "admin";
      const isDoctorViewingPatient =
        req.user.role === "doctor" && owner.role === "patient";

      if (!isOwner && !isAdmin && !isDoctorViewingPatient) {
        return res.status(403).json({ message: "Access denied." });
      }

      const contentType = file.contentType;

      if (!["image/jpeg", "image/png", "image/webp"].includes(contentType)) {
        return res.status(415).json({ message: "Unsupported image type." });
      }

      res.set("Content-Type", contentType);
      res.set("Cache-Control", "private, no-store");

      return bucket.openDownloadStream(objectId).pipe(res);
    } catch (error) {
      console.error("Private profile image error:", error.message);
      return res.status(500).json({ message: "Unable to retrieve image." });
    }
  }
);

module.exports = router;
