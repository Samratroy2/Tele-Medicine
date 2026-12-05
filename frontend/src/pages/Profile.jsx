
import React, { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "../contexts/AuthContext";
import "./Profile.css";
import API_URL from "../config";

const DEFAULT_IMAGE = "/default-profile.png";

export default function Profile() {
  const { token, user, setUser } = useAuth();

  const [profile, setProfile] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState({});
  const [imageFile, setImageFile] = useState(null);
  const [msg, setMsg] = useState("");
  const [profileImage, setProfileImage] = useState(DEFAULT_IMAGE);

  const authConfig = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  // Fetch current profile using JWT Bearer token
  useEffect(() => {
    let cancelled = false;

    if (!token) {
      setMsg("Please log in again.");
      return;
    }

    const fetchProfile = async () => {
      try {
        const res = await axios.get(
          `${API_URL}/api/users/me`,
          authConfig
        );

        if (!cancelled) {
          setProfile(res.data);
          setForm(res.data);
        }
      } catch (err) {
        if (!cancelled) {
          setMsg(
            err.response?.data?.message ||
            "Failed to load profile. Please log in again."
          );
        }
      }
    };

    fetchProfile();

    return () => {
      cancelled = true;
    };
  }, [token]);

  // Load profile image
  useEffect(() => {
    if (!profile?.image) {
      setProfileImage(DEFAULT_IMAGE);
      return;
    }

    let objectUrl = null;
    let cancelled = false;

    const loadImage = async () => {
      try {
        let response;

        if (
          profile.image.startsWith("/uploads/") ||
          /^[a-fA-F0-9]{24}$/.test(profile.image) ||
          !profile.image.startsWith("http")
        ) {
          let imageUrl;

          if (profile.image.startsWith("/uploads/")) {
            imageUrl = `${API_URL}${profile.image}`;
          } else if (/^[a-fA-F0-9]{24}$/.test(profile.image)) {
            imageUrl = `${API_URL}/api/profile-images/private/${profile.image}`;
          } else {
            imageUrl = `${API_URL}/uploads/${encodeURIComponent(profile.image)}`;
          }

          response = await axios.get(imageUrl, {
            ...authConfig,
            responseType: "blob",
          });
        } else {
          response = await axios.get(profile.image, {
            responseType: "blob",
          });
        }

        if (cancelled) return;

        objectUrl = URL.createObjectURL(response.data);
        setProfileImage(objectUrl);
      } catch (error) {
        console.error(
          "Profile image loading failed:",
          error.response?.data || error.message
        );

        if (!cancelled) {
          setProfileImage(DEFAULT_IMAGE);
        }
      }
    };

    loadImage();

    return () => {
      cancelled = true;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [profile?.image, token]);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleImageChange = (e) => {
    setImageFile(e.target.files[0] || null);
  };

  // Update profile using JWT Bearer token
  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg("");

    if (!token) {
      setMsg("Please log in again.");
      return;
    }

    const data = new FormData();

    Object.keys(form).forEach((key) => {
      if (Array.isArray(form[key])) {
        data.append(key, form[key].join(","));
      } else if (
        form[key] !== undefined &&
        form[key] !== null
      ) {
        data.append(key, form[key]);
      }
    });

    if (imageFile) {
      data.append("image", imageFile);
    }

    try {
      const res = await axios.put(
        `${API_URL}/api/users/me`,
        data,
        authConfig
      );

      setProfile(res.data);
      setForm(res.data);
      setImageFile(null);
      setEditMode(false);
      setMsg("Profile updated successfully!");

      if (setUser) {
        setUser(res.data);
      }
    } catch (err) {
      setMsg(
        err.response?.data?.message || "Update failed"
      );
    }
  };

  if (!profile) {
    return <p>{msg || "Loading..."}</p>;
  }

  return (
    <div className="profile-container">
      <h1>My Profile</h1>

      <img
        src={profileImage}
        alt={profile.name}
        className="profile-photo"
        onError={(e) => {
          e.currentTarget.onerror = null;
          e.currentTarget.src = DEFAULT_IMAGE;
        }}
      />

      {!editMode ? (
        <div className="profile-details">
          <p><strong>Name:</strong> {profile.name}</p>
          <p><strong>Email:</strong> {profile.email}</p>
          <p><strong>Role:</strong> {profile.role}</p>

          {profile.role === "doctor" && (
            <>
              <p><strong>Specialization:</strong> {profile.specialization || "N/A"}</p>
              <p><strong>Experience:</strong> {profile.experience || "N/A"}</p>
              <p><strong>Availability:</strong> {profile.availability?.join(", ") || "N/A"}</p>
              <p><strong>Patients Served:</strong> {profile.patientsServed || 0}</p>
              <p><strong>Rating:</strong> {profile.rating || "N/A"}</p>
              <p><strong>Location:</strong> {profile.location || "N/A"}</p>
              <p><strong>Contact:</strong> {profile.contact || "N/A"}</p>
            </>
          )}

          {profile.role === "patient" && (
            <>
              <p><strong>Age:</strong> {profile.age || "N/A"}</p>
              <p><strong>Medical History:</strong> {profile.medicalHistory?.join(", ") || "N/A"}</p>
              <p><strong>Location:</strong> {profile.location || "N/A"}</p>
              <p><strong>Contact:</strong> {profile.contact || "N/A"}</p>
            </>
          )}

          {profile.role === "pharmacist" && (
            <>
              <p><strong>Pharmacy Name:</strong> {profile.pharmacyName || "N/A"}</p>
              <p><strong>License Number:</strong> {profile.licenseNumber || "N/A"}</p>
              <p><strong>Address:</strong> {profile.address || "N/A"}</p>
              <p><strong>Location:</strong> {profile.location || "N/A"}</p>
              <p><strong>Available Medicines:</strong> {profile.medicines?.join(", ") || "N/A"}</p>
              <p><strong>Availability:</strong> {profile.availability?.join(", ") || "N/A"}</p>
            </>
          )}

          <button
            className="edit-btn"
            onClick={() => setEditMode(true)}
          >
            Edit Profile
          </button>
        </div>
      ) : (
        <form className="profile-form" onSubmit={handleSubmit}>
          <input
            name="name"
            value={form.name || ""}
            onChange={handleChange}
            placeholder="Name"
            required
          />

          <input
            name="email"
            value={form.email || ""}
            onChange={handleChange}
            placeholder="Email"
            type="email"
            required
          />

          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleImageChange}
          />

          {profile.role === "doctor" && (
            <>
              <input
                name="specialization"
                value={form.specialization || ""}
                onChange={handleChange}
                placeholder="Specialization"
              />

              <input
                name="experience"
                value={form.experience || ""}
                onChange={handleChange}
                type="number"
                placeholder="Experience"
              />

              <input
                name="availability"
                value={form.availability?.join(", ") || ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    availability: e.target.value.split(",").map(s => s.trim()).filter(Boolean),
                  })
                }
                placeholder="Availability (comma separated)"
              />

              <input
                name="location"
                value={form.location || ""}
                onChange={handleChange}
                placeholder="Location"
              />

              <input
                name="contact"
                value={form.contact || ""}
                onChange={handleChange}
                placeholder="Contact"
              />

              <input
                name="patientsServed"
                value={form.patientsServed || ""}
                onChange={handleChange}
                type="number"
                placeholder="Patients Served"
              />

              <input
                name="rating"
                value={form.rating || ""}
                onChange={handleChange}
                type="number"
                placeholder="Rating"
              />
            </>
          )}

          {profile.role === "patient" && (
            <>
              <input
                name="age"
                value={form.age || ""}
                onChange={handleChange}
                type="number"
                placeholder="Age"
              />

              <textarea
                name="medicalHistory"
                value={form.medicalHistory?.join(", ") || ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    medicalHistory: e.target.value.split(",").map(s => s.trim()).filter(Boolean),
                  })
                }
                placeholder="Medical History (comma separated)"
              />

              <input
                name="location"
                value={form.location || ""}
                onChange={handleChange}
                placeholder="Location"
              />

              <input
                name="contact"
                value={form.contact || ""}
                onChange={handleChange}
                placeholder="Contact"
              />
            </>
          )}

          {profile.role === "pharmacist" && (
            <>
              <input
                name="pharmacyName"
                value={form.pharmacyName || ""}
                onChange={handleChange}
                placeholder="Pharmacy Name"
              />

              <input
                name="licenseNumber"
                value={form.licenseNumber || ""}
                onChange={handleChange}
                placeholder="License Number"
              />

              <input
                name="address"
                value={form.address || ""}
                onChange={handleChange}
                placeholder="Address"
              />

              <input
                name="location"
                value={form.location || ""}
                onChange={handleChange}
                placeholder="Location"
              />

              <textarea
                name="medicines"
                value={form.medicines?.join(", ") || ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    medicines: e.target.value.split(",").map(s => s.trim()).filter(Boolean),
                  })
                }
                placeholder="Available Medicines (comma separated)"
              />

              <input
                name="availability"
                value={form.availability?.join(", ") || ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    availability: e.target.value.split(",").map(s => s.trim()).filter(Boolean),
                  })
                }
                placeholder="Availability (comma separated)"
              />
            </>
          )}

          <button type="submit" className="save-btn">
            Save Changes
          </button>

          <button
            type="button"
            className="cancel-btn"
            onClick={() => {
              setEditMode(false);
              setForm(profile);
              setImageFile(null);
            }}
          >
            Cancel
          </button>

          {msg && (
            <p className={`msg ${msg.includes("success") ? "success" : "error"}`}>
              {msg}
            </p>
          )}
        </form>
      )}

      {!editMode && msg && (
        <p className={`msg ${msg.includes("success") ? "success" : "error"}`}>
          {msg}
        </p>
      )}
    </div>
  );
}
