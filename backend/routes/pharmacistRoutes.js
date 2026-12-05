
const express = require("express");
const router = express.Router();

const { auth, requireRole } = require("../middleware/auth");
const pharmacistController = require("../controllers/pharmacistController");

// Pharmacist's own profile - pharmacist only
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

// Medicine search - all permitted roles
router.get(
  "/search/medicine",
  auth,
  requireRole("admin", "doctor", "patient", "pharmacist"),
  pharmacistController.searchMedicine
);

// Pharmacist directory - all roles can view
router.get(
  "/",
  auth,
  requireRole("admin", "doctor", "patient", "pharmacist"),
  pharmacistController.getAllPharmacists
);

// Individual pharmacist details - all roles can view
router.get(
  "/:userId",
  auth,
  requireRole("admin", "doctor", "patient", "pharmacist"),
  pharmacistController.getPharmacistByUserId
);

module.exports = router;
