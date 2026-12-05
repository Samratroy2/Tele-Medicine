
const fs = require("fs");
const path = require("path");
const User = require("../models/User");

const dummyPharmacistFile = path.join(
  __dirname,
  "../data/dummyPharmacistData.json"
);

const readPharmacists = () => {
  if (!fs.existsSync(dummyPharmacistFile)) return [];

  const data = JSON.parse(
    fs.readFileSync(dummyPharmacistFile, "utf8")
  );

  return Array.isArray(data) ? data : [];
};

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

// Combine MongoDB and JSON profiles without duplicates.
const getAllProfiles = async () => {
  const databasePharmacists = await User.find({
    role: "pharmacist",
    $or: [
      { status: "approved" },
      { status: { $exists: false } },
    ],
  })
    .select(
      "userId name email image medicines location pharmacyName contact"
    )
    .lean();

  const databaseIds = new Set(
    databasePharmacists.map((p) => p.userId)
  );

  const jsonPharmacists = readPharmacists().filter(
    (p) => !databaseIds.has(p.userId)
  );

  return [
    ...databasePharmacists.map(safePharmacist),
    ...jsonPharmacists.map(safePharmacist),
  ];
};

// GET all pharmacists
exports.getAllPharmacists = async (req, res) => {
  try {
    const pharmacists = await getAllProfiles();
    res.json(pharmacists);
  } catch (error) {
    console.error("Get pharmacists error:", error.message);
    res.status(500).json({
      message: "Unable to retrieve pharmacists.",
    });
  }
};

// GET pharmacist by userId
exports.getPharmacistByUserId = async (req, res) => {
  try {
      const databasePharmacist = await User.findOne({
        userId: req.params.userId,
        role: "pharmacist",
        $or: [
          { status: "approved" },
          { status: { $exists: false } },
        ],
      })
      .select(
        "userId name email image medicines location pharmacyName contact"
      )
      .lean();

    if (databasePharmacist) {
      return res.json(safePharmacist(databasePharmacist));
    }

    const jsonPharmacist = readPharmacists().find(
      (p) => p.userId === req.params.userId
    );

    if (!jsonPharmacist) {
      return res.status(404).json({
        message: "Pharmacist not found.",
      });
    }

    res.json(safePharmacist(jsonPharmacist));
  } catch (error) {
    console.error("Get pharmacist error:", error.message);
    res.status(500).json({
      message: "Unable to retrieve pharmacist details.",
    });
  }
};

// GET logged-in pharmacist profile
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

    res.json(safePharmacist(pharmacist));
  } catch (error) {
    console.error("Get own pharmacist profile error:", error.message);
    res.status(500).json({
      message: "Unable to retrieve your profile.",
    });
  }
};

// SEARCH pharmacists by medicine name
exports.searchMedicine = async (req, res) => {
  try {
    const name =
      typeof req.query.name === "string"
        ? req.query.name.trim().toLowerCase()
        : "";

    if (!name || name.length > 100) {
      return res.status(400).json({
        message: "A valid medicine name is required.",
      });
    }

    const pharmacists = await getAllProfiles();

    const results = pharmacists.filter((pharmacist) =>
      pharmacist.medicines.some(
        (medicine) =>
          typeof medicine === "string" &&
          medicine.toLowerCase().includes(name)
      )
    );

    res.json(results);
  } catch (error) {
    console.error("Medicine search error:", error.message);
    res.status(500).json({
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
    }

    if (updates.name !== undefined) {
      updates.name = updates.name.trim();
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
      { $set: updates },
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

    res.json({
      message: "Profile updated successfully.",
      pharmacist: safePharmacist(pharmacist.toObject()),
    });
  } catch (error) {
    console.error("Update pharmacist error:", error.message);
    res.status(500).json({
      message: "Unable to update pharmacist profile.",
    });
  }
};
