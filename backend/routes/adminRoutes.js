
const express = require("express");
const router = express.Router();

const User = require("../models/User");
const Appointment = require("../models/appointment");

const { auth } = require("../middleware/auth");
const isAdmin = require("../middleware/isAdmin");

const PROTECTED_DEMO_IDS = [
  "demo_admin",
  "demo_doctor",
  "demo_patient",
  "demo_pharmacist",
];

// GET all users - admin only
router.get("/users", auth, isAdmin, async (req, res) => {
  try {
    const users = await User.find()
      .select("name email userId role gender image status")
      .lean();

    res.json(users);
  } catch (error) {
    console.error("Admin users error:", error.message);
    res.status(500).json({
      message: "Unable to retrieve users.",
    });
  }
});

// GET pending doctor and pharmacist registrations
router.get("/pending-approvals", auth, isAdmin, async (req, res) => {
  try {
    const users = await User.find({
      role: { $in: ["doctor", "pharmacist"] },
      status: "pending",
    })
      .select(
        "name email userId role gender specialization experience location contact pharmacyName image status createdAt"
      )
      .sort({ createdAt: 1 })
      .lean();

    res.json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    console.error("Pending approvals error:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to retrieve pending registrations.",
    });
  }
});

// APPROVE doctor or pharmacist registration
router.patch("/approve/:userId", auth, isAdmin, async (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId || userId.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    const user = await User.findOne({
      userId,
      role: { $in: ["doctor", "pharmacist"] },
      status: "pending",
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Pending registration not found.",
      });
    }

    user.status = "approved";
    user.approvedAt = new Date();
    user.approvedBy = req.user._id;
    user.rejectionReason = "";

    await user.save();

    res.json({
      success: true,
      message: "Registration approved successfully.",
      user: {
        userId: user.userId,
        name: user.name,
        role: user.role,
        status: user.status,
      },
    });
  } catch (error) {
    console.error("Approve registration error:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to approve registration.",
    });
  }
});

// REJECT doctor or pharmacist registration
router.patch("/reject/:userId", auth, isAdmin, async (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId || userId.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    const user = await User.findOne({
      userId,
      role: { $in: ["doctor", "pharmacist"] },
      status: "pending",
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Pending registration not found.",
      });
    }

    user.status = "rejected";
    user.approvedAt = null;
    user.approvedBy = req.user._id;
    user.rejectionReason = "Registration rejected by administrator.";

    await user.save();

    res.json({
      success: true,
      message: "Registration rejected successfully.",
      user: {
        userId: user.userId,
        name: user.name,
        role: user.role,
        status: user.status,
      },
    });
  } catch (error) {
    console.error("Reject registration error:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to reject registration.",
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
