
import React, { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "../contexts/AuthContext";
import "./DoctorAppointments.css";

import API_URL from "../config";

const DoctorAppointments = () => {
  const { user, token } = useAuth();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchAppointments = async () => {
      if (!user?.userId || !token) {
        setAppointments([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const res = await axios.get(
          `${API_URL}/api/appointments/doctor/${user.userId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        setAppointments(res.data || []);
      } catch (err) {
        console.error(
          "Fetch doctor appointments error:",
          err.response?.data || err.message
        );

        setError(
          err.response?.data?.message ||
          "Failed to fetch appointments."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchAppointments();
  }, [user?.userId, token]);

  const handleAction = async (
    appointmentId,
    action,
    meetLink = ""
  ) => {
    try {
      const res = await axios.put(
        `${API_URL}/api/appointments/${appointmentId}`,
        { status: action, meetLink },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setAppointments((prev) =>
        prev.map((appointment) =>
          appointment.id === appointmentId
            ? {
                ...appointment,
                status: res.data.status,
                meetLink: res.data.meetLink,
              }
            : appointment
        )
      );
    } catch (err) {
      console.error(
        "Update appointment error:",
        err.response?.data || err.message
      );

      alert(
        err.response?.data?.message ||
        "Failed to update appointment."
      );
    }
  };

  const handlePrescriptionUpload = async (
    appointmentId,
    file
  ) => {
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("File size must not exceed 5 MB.");
      return;
    }

    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png",
    ];

    if (!allowedTypes.includes(file.type)) {
      alert("Only PDF, JPG and PNG files are allowed.");
      return;
    }

    const formData = new FormData();
    formData.append("prescription", file);

    try {
      const res = await axios.post(
        `${API_URL}/api/appointments/${appointmentId}/prescription`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setAppointments((prev) =>
        prev.map((appointment) =>
          appointment.id === appointmentId
            ? {
                ...appointment,
                prescription:
                  res.data.appointment.prescription,
              }
            : appointment
        )
      );

      alert("Prescription uploaded successfully!");
    } catch (err) {
      console.error(
        "Prescription upload error:",
        err.response?.data || err.message
      );

      alert(
        err.response?.data?.message ||
        "Failed to upload prescription."
      );
    }
  };

  const downloadPrescription = async (appointmentId) => {
    try {
      const res = await axios.get(
        `${API_URL}/api/appointments/${appointmentId}/prescription`,
        {
          responseType: "blob",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const mimeType = res.headers["content-type"] || "";

      const extension = mimeType.includes("pdf")
        ? "pdf"
        : mimeType.includes("png")
        ? "png"
        : mimeType.includes("webp")
        ? "webp"
        : "jpg";

      const blobUrl = window.URL.createObjectURL(res.data);
      const link = document.createElement("a");

      link.href = blobUrl;
      link.download = `prescription-${appointmentId}.${extension}`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        window.URL.revokeObjectURL(blobUrl);
      }, 1000);
    } catch (err) {
      console.error(
        "Prescription download error:",
        err.response?.data || err.message
      );

      alert(
        "Unable to download prescription. Please try again."
      );
    }
  };

  if (loading) {
    return <p className="loading-text">Loading appointments...</p>;
  }

  if (error) {
    return <p className="error-text">{error}</p>;
  }

  return (
    <div className="doctor-appointments-container">
      <h2>Appointment Requests</h2>

      {appointments.length === 0 && (
        <p>No appointments found.</p>
      )}

      {appointments.map((app) => (
        <div key={app.id} className="appointment-card">
          <p>
            <strong>Patient:</strong>{" "}
            {app.patientName} ({app.patientEmail})
          </p>

          <p>
            <strong>Date:</strong> {app.date}{" "}
            <strong>Time:</strong> {app.time}
          </p>

          <p
            className={`appointment-status appointment-status-${app.status}`}
          >
            <strong>Status:</strong> {app.status}
          </p>

          {app.prescription && (
            <button
              onClick={() => downloadPrescription(app.id)}
            >
              Download Prescription
            </button>
          )}

          {app.status === "pending" && (
            <div className="action-box">
              <input
                type="text"
                placeholder="Enter meeting link"
                value={app.meetLink || ""}
                onChange={(e) =>
                  setAppointments((prev) =>
                    prev.map((appointment) =>
                      appointment.id === app.id
                        ? {
                            ...appointment,
                            meetLink: e.target.value,
                          }
                        : appointment
                    )
                  )
                }
                className="meeting-input"
              />

              <button
                className="btn-approve"
                onClick={() =>
                  handleAction(
                    app.id,
                    "approved",
                    app.meetLink || ""
                  )
                }
              >
                Approve
              </button>

              <button
                className="btn-reject"
                onClick={() =>
                  handleAction(app.id, "rejected")
                }
              >
                Reject
              </button>
            </div>
          )}

          {app.status === "approved" && (
            <div className="prescription-box">
              <label>
                <strong>Upload/Replace Prescription:</strong>
              </label>

              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => {
                  handlePrescriptionUpload(
                    app.id,
                    e.target.files[0]
                  );
                  e.target.value = "";
                }}
              />
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default DoctorAppointments;
