
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const nodemailer = require("nodemailer");
const { randomBytes } = require("crypto");

require("dotenv").config();

// Temporary OTP store.
// This is suitable only for the local demonstration.
const otpStore = {};

// Generate JWT token
const generateToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }

  return jwt.sign(
    { id: user._id },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};


// ================== SIGNUP =================

const signupUser = async (req, res) => {
  try {
    const { name, email, password, gender } = req.body;

    // Only these roles are allowed through public signup.
    const requestedRole = req.body.role || "patient";

    console.log("========== SIGNUP DEBUG ==========");
    console.log("Request body:", req.body);
    console.log("Received role:", req.body.role);
    console.log("Final role:", requestedRole);
    console.log("==================================");

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !gender
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, email, password and gender are required.",
      });
    }

    if (!["patient", "doctor", "pharmacist"].includes(requestedRole)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role selection.",
      });
    }

    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (normalizedName.length < 2 || normalizedName.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Name must contain between 2 and 100 characters.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters.",
      });
    }

    if (!["male", "female", "other"].includes(gender)) {
      return res.status(400).json({
        success: false,
        message: "Invalid gender selection.",
      });
    }

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    // The server determines the account status.
    const accountStatus =
      requestedRole === "patient" ? "approved" : "pending";

    // Generate a unique ID using the selected role.
    const userId = `${requestedRole}_${Date.now()}_${randomBytes(4).toString("hex")}`;

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: normalizedName,
      email: normalizedEmail,
      password: hashedPassword,
      userId,
      role: requestedRole,
      gender,
      status: accountStatus,
      approvedAt:
        accountStatus === "approved" ? new Date() : null,
      approvedBy: null,
      rejectionReason: "",
    });

    const userResponse = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      gender: user.gender,
      userId: user.userId,
      image: user.image,
      status: user.status,
    };

    // Patients can log in immediately.
    if (requestedRole === "patient") {
      const token = generateToken(user);

      return res.status(201).json({
        success: true,
        status: "approved",
        message: "Patient account created successfully.",
        user: userResponse,
        token,
      });
    }

    // Doctors and pharmacists must wait for admin approval.
    return res.status(201).json({
      success: true,
      status: "pending",
      message:
        "Registration submitted successfully. Your account is awaiting admin approval.",
      user: userResponse,
    });

  } catch (err) {
    console.error("Signup error:", err.message);

    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This email or user ID is already registered.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create account. Please try again.",
    });
  }
};


// ================== LOGIN ==================

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail,
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Check approval status after verifying the password.
    // Missing status is allowed for older existing accounts.
    if (
      ["doctor", "pharmacist"].includes(user.role) &&
      user.status &&
      user.status !== "approved"
    ) {
      if (user.status === "pending") {
        return res.status(403).json({
          success: false,
          status: "pending",
          message: "Your account is awaiting admin approval.",
        });
      }

      return res.status(403).json({
        success: false,
        status: user.status,
        message:
          "Your registration has not been approved. Please contact the administrator.",
      });
    }

    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        gender: user.gender,
        userId: user.userId,
        image: user.image,
        status: user.status || "approved",
      },
      token,
    });

  } catch (err) {
    console.error("Login error:", err.message);

    return res.status(500).json({
      success: false,
      message: "Unable to login. Please try again.",
    });
  }
};


// ================== FORGOT PASSWORD ==================
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail,
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found with this email",
      });
    }

    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      return res.status(503).json({
        success: false,
        message: "Password reset email service is not configured.",
      });
    }

    const otp = Math.floor(
      100000 + Math.random() * 900000
    ).toString();

    otpStore[normalizedEmail] = {
      otp,
      expiresAt: Date.now() + 10 * 60 * 1000,
    };

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    await transporter.sendMail({
      from: `"Healthcare Demo" <${process.env.EMAIL_USER}>`,
      to: normalizedEmail,
      subject: "Password Reset OTP",
      text: `Your password reset OTP is ${otp}. It expires in 10 minutes.`,
    });

    return res.status(200).json({
      success: true,
      message: "OTP sent to your registered email address",
    });

  } catch (err) {
    console.error("Forgot password error:", err.message);

    return res.status(500).json({
      success: false,
      message: "Unable to send password reset OTP",
    });
  }
};

// ================== RESET PASSWORD ==================
const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Email, OTP and new password are required",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const entry = otpStore[normalizedEmail];

    if (
      !entry ||
      entry.otp !== otp ||
      entry.expiresAt < Date.now()
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired OTP",
      });
    }

    const user = await User.findOne({
      email: normalizedEmail,
    });

    if (!user) {
      delete otpStore[normalizedEmail];

      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    user.password = await bcrypt.hash(newPassword, 10);

    await user.save();

    delete otpStore[normalizedEmail];

    return res.status(200).json({
      success: true,
      message: "Password reset successful",
    });

  } catch (err) {
    console.error("Reset password error:", err.message);

    return res.status(500).json({
      success: false,
      message: "Unable to reset password",
    });
  }
};

// ================== EXPORTS ==================
module.exports = {
  signupUser,
  loginUser,
  forgotPassword,
  resetPassword,
};
