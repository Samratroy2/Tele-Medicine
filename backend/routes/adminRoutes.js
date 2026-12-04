
const express = require("express");
const router = express.Router();

const User = require("../models/User");
const Appointment = require("../models/Appointment");

const { auth } = require("../middleware/auth");
const isAdmin = require("../middleware/isAdmin");

const PROTECTED_DEMO_IDS = [
  "demo_admin",
  "demo_doctor",
  "demo_patient",
  "demo_pharmacist",
];

// GET all users - admin only
router.get("/", auth, isAdmin, async (req, res) => {
  try {
    const users = await User.find()
      .select("name email userId role gender image")
      .lean();

    res.json(users);
  } catch (error) {
    console.error("Admin users error:", error.message);
    res.status(500).json({
      message: "Unable to retrieve users.",
    });
  }
});

// DELETE user by userId - admin only
router.delete("/users/:userId", auth, isAdmin, async (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId || userId.length > 100) {
      return res.status(400).json({
        message: "Invalid user ID.",
      });
    }

    if (PROTECTED_DEMO_IDS.includes(userId)) {
      return res.status(403).json({
        message: "Predefined demo accounts cannot be deleted.",
      });
    }

    const user = await User.findOne({ userId });

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    if (user.role === "admin") {
      return res.status(403).json({
        message: "Administrator accounts cannot be deleted here.",
      });
    }

    const linkedAppointments = await Appointment.countDocuments({
      $or: [
        { doctorId: userId },
        { patientId: userId },
      ],
    });

    if (linkedAppointments > 0) {
      return res.status(409).json({
        message:
          "This user has linked appointments. Resolve those records before deletion.",
        linkedAppointments,
      });
    }

    await user.deleteOne();

    // Do not modify JSON demonstration profiles.
    res.json({
      success: true,
      message: "User deleted successfully.",
    });
  } catch (error) {
    console.error("Admin delete user error:", error.message);
    res.status(500).json({
      message: "Unable to delete user.",
    });
  }
});

module.exports = router;
