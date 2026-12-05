
import React, { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "../contexts/AuthContext";
import "./MyAppointments.css";

import API_URL from "../config";

const MyAppointments = () => {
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
          `${API_URL}/api/appointments/patient/${user.userId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        setAppointments(res.data || []);
      } catch (err) {
        console.error(
          "Fetch patient appointments error:",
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

      alert("Unable to download prescription. Please try again.");
    }
  };

  if (loading) {
    return <p className="loading-text">Loading appointments...</p>;
  }

  if (error) {
    return <p className="error-text">{error}</p>;
  }

  return (
    <div className="my-appointments-container">
      <h2>My Appointments</h2>

      {appointments.length === 0 && (
        <p>No appointments found.</p>
      )}

      {appointments.map((app) => (
        <div key={app.id} className="appointment-card">
          <p>
            <strong>Doctor:</strong>{" "}
            {app.doctorName} ({app.doctorEmail})
          </p>

          <p>
            <strong>Date:</strong> {app.date}{" "}
            <strong>Time:</strong> {app.time}
          </p>

          <p>
            <strong>Status:</strong> {app.status}
          </p>

          {app.meetLink && (
            <p>
              <strong>Meeting Link:</strong>{" "}
              <a
                href={app.meetLink}
                target="_blank"
                rel="noreferrer"
              >
                {app.meetLink}
              </a>
            </p>
          )}

          {app.prescription && (
            <button
              onClick={() => downloadPrescription(app.id)}
            >
              Download Prescription
            </button>
          )}
        </div>
      ))}
    </div>
  );
};

export default MyAppointments;
