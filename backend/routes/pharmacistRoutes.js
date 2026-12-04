
const express = require("express");
const router = express.Router();

const { auth, requireRole } = require("../middleware/auth");
const pharmacistController = require("../controllers/pharmacistController");

// Logged-in pharmacist's own profile
// Keep this route before /:userId.
router.get(
  "/me",
  auth,
  requireRole("pharmacist"),
  pharmacistController.getMyProfile
);

router.put(
  "/me",
  auth,
  requireRole("pharmacist"),
  pharmacistController.updateMyProfile
);

// Search medicines: admin, pharmacist, and patient
router.get(
  "/search/medicine",
  auth,
  requireRole("admin", "pharmacist", "patient"),
  pharmacistController.searchMedicine
);

// Pharmacist directory: admin and pharmacist only
router.get(
  "/",
  auth,
  requireRole("admin", "pharmacist"),
  pharmacistController.getAllPharmacists
);

// Individual pharmacist details
router.get(
  "/:userId",
  auth,
  requireRole("admin", "pharmacist"),
  pharmacistController.getPharmacistByUserId
);

module.exports = router;
