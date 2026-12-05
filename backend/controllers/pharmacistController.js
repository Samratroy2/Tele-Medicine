
const User = require("../models/User");

// Only return fields required by the frontend.
const safePharmacist = (pharmacist) => ({
  userId: pharmacist.userId,
  name: pharmacist.name || "N/A",
  email: pharmacist.email || "",
  role: "pharmacist",
  image: pharmacist.image || "",
  medicines: Array.isArray(pharmacist.medicines)
    ? pharmacist.medicines
    : [],
  availability: Array.isArray(pharmacist.availability)
    ? pharmacist.availability
    : [],
  location: pharmacist.location || "",
  pharmacyName: pharmacist.pharmacyName || "",
  licenseNumber: pharmacist.licenseNumber || "",
  address: pharmacist.address || "",
  contact: pharmacist.contact || "",
});

// Retrieve approved pharmacist profiles exclusively from MongoDB.
const getAllProfiles = async () => {
  const pharmacists = await User.find({
    role: "pharmacist",
    status: "approved",
  })
    .select(
      "userId name email image medicines availability location pharmacyName licenseNumber address contact"
    )
    .lean();

  return pharmacists.map(safePharmacist);
};

// GET all approved pharmacists
exports.getAllPharmacists = async (req, res) => {
  try {
    const pharmacists = await getAllProfiles();

    return res.json(pharmacists);
  } catch (error) {
    console.error("Get pharmacists error:", error.message);

    return res.status(500).json({
      message: "Unable to retrieve pharmacists.",
    });
  }
};

// GET approved pharmacist by userId
exports.getPharmacistByUserId = async (req, res) => {
  try {
    const pharmacist = await User.findOne({
      userId: req.params.userId,
      role: "pharmacist",
      status: "approved",
    })
      .select(
        "userId name email image medicines availability location pharmacyName licenseNumber address contact"
      )
      .lean();

    if (!pharmacist) {
      return res.status(404).json({
        message: "Pharmacist not found.",
      });
    }

    return res.json(safePharmacist(pharmacist));
  } catch (error) {
    console.error("Get pharmacist error:", error.message);

    return res.status(500).json({
      message: "Unable to retrieve pharmacist details.",
    });
  }
};

// GET logged-in pharmacist's own profile
exports.getMyProfile = async (req, res) => {
  try {
    const pharmacist = await User.findOne({
      _id: req.user._id,
      role: "pharmacist",
    })
      .select("-password")
      .lean();

    if (!pharmacist) {
      return res.status(404).json({
        message: "Pharmacist not found.",
      });
    }

    return res.json(safePharmacist(pharmacist));
  } catch (error) {
    console.error(
      "Get own pharmacist profile error:",
      error.message
    );

    return res.status(500).json({
      message: "Unable to retrieve your profile.",
    });
  }
};

// SEARCH approved pharmacists by medicine name
exports.searchMedicine = async (req, res) => {
  try {
    const name =
      typeof req.query.name === "string"
        ? req.query.name.trim()
        : "";

    if (!name || name.length > 100) {
      return res.status(400).json({
        message: "A valid medicine name is required.",
      });
    }

    // Search medicine names directly in MongoDB.
    const pharmacists = await User.find({
      role: "pharmacist",
      status: "approved",
      medicines: {
        $elemMatch: {
          $regex: name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
          $options: "i",
        },
      },
    })
      .select(
        "userId name email image medicines availability location pharmacyName licenseNumber address contact"
      )
      .lean();

    return res.json(pharmacists.map(safePharmacist));
  } catch (error) {
    console.error("Medicine search error:", error.message);

    return res.status(500).json({
      message: "Unable to search medicines.",
    });
  }
};

// UPDATE logged-in pharmacist profile
exports.updateMyProfile = async (req, res) => {
  try {
    const allowedFields = [
      "name",
      "pharmacyName",
      "location",
      "contact",
      "medicines",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] = req.body[field];
      }
    }

    if (
      updates.name !== undefined &&
      (typeof updates.name !== "string" || !updates.name.trim())
    ) {
      return res.status(400).json({
        message: "A valid name is required.",
      });
    }

    for (const field of ["pharmacyName", "location", "contact"]) {
      if (
        updates[field] !== undefined &&
        typeof updates[field] !== "string"
      ) {
        return res.status(400).json({
          message: `Invalid ${field}.`,
        });
      }
    }

    if (updates.medicines !== undefined) {
      if (typeof updates.medicines === "string") {
        updates.medicines = updates.medicines
          .split(",")
          .map((medicine) => medicine.trim())
          .filter(Boolean);
      }

      if (
        !Array.isArray(updates.medicines) ||
        !updates.medicines.every(
          (medicine) =>
            typeof medicine === "string" &&
            medicine.trim().length > 0 &&
            medicine.length <= 100
        )
      ) {
        return res.status(400).json({
          message: "Medicines must be a valid list of names.",
        });
      }

      updates.medicines = updates.medicines.map(
        (medicine) => medicine.trim()
      );
    }

    if (updates.name !== undefined) {
      updates.name = updates.name.trim();
    }

    if (updates.pharmacyName !== undefined) {
      updates.pharmacyName = updates.pharmacyName.trim();
    }

    if (updates.location !== undefined) {
      updates.location = updates.location.trim();
    }

    if (updates.contact !== undefined) {
      updates.contact = updates.contact.trim();
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: "No valid profile fields provided.",
      });
    }

    const pharmacist = await User.findOneAndUpdate(
      {
        _id: req.user._id,
        role: "pharmacist",
      },
      {
        $set: updates,
      },
      {
        new: true,
        runValidators: true,
      }
    ).select("-password");

    if (!pharmacist) {
      return res.status(404).json({
        message: "Pharmacist not found.",
      });
    }

    return res.json({
      message: "Profile updated successfully.",
      pharmacist: safePharmacist(pharmacist.toObject()),
    });
  } catch (error) {
    console.error("Update pharmacist error:", error.message);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "A user with these details already exists.",
      });
    }

    return res.status(500).json({
      message: "Unable to update pharmacist profile.",
    });
  }
};
