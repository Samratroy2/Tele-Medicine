
import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../contexts/AuthContext";
import "./BookAppointment.css";

import API_URL from "../config";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
];

const BookAppointment = () => {
  const { user, token } = useAuth();
  const { doctorId } = useParams();

  const [doctor, setDoctor] = useState(null);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [prescription, setPrescription] = useState(null);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchDoctor = async () => {
      try {
        const res = await axios.get(
          `${API_URL}/api/doctors/${doctorId}`
        );

        setDoctor(res.data);
      } catch (err) {
        console.error("Fetch doctor error:", err);
        setMessage("Failed to load doctor profile.");
      }
    };

    fetchDoctor();
  }, [doctorId]);

  const handlePrescriptionChange = (e) => {
    const file = e.currentTarget?.files?.[0] || null;

    if (!file) {
      setPrescription(null);
      return;
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      setMessage("Only PDF, JPG and PNG files are allowed.");
      e.currentTarget.value = "";
      setPrescription(null);
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setMessage("File size must not exceed 5 MB.");
      e.currentTarget.value = "";
      setPrescription(null);
      return;
    }

    setMessage("");
    setPrescription(file);
  };

  const handleBook = async () => {
    if (!doctor || submitting) return;

    if (!token) {
      setMessage("Please log in again before booking.");
      return;
    }

    if (!doctor.canBook) {
      setMessage(
        "This doctor profile is available for browsing only. Please select a demo doctor account to book."
      );
      return;
    }

    if (user?.role !== "patient") {
      setMessage("Only patient accounts can book appointments.");
      return;
    }

    if (!date || !time) {
      setMessage("Please select date and time.");
      return;
    }

    try {
      setSubmitting(true);
      setMessage("");

      const formData = new FormData();

      // Patient identity is verified by backend JWT authentication.
      formData.append("doctorId", doctor.userId);
      formData.append("date", date);
      formData.append("time", time);

      if (prescription) {
        formData.append("prescriptionFile", prescription);
      }

      const res = await axios.post(
        `${API_URL}/api/appointments`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setMessage(
        res.data.message ||
        "Appointment request sent successfully!"
      );

      setPrescription(null);
      setDate("");
      setTime("");

      const fileInput = document.getElementById(
        "prescriptionFile"
      );

      if (fileInput) {
        fileInput.value = "";
      }
    } catch (err) {
      console.error(
        "Booking error:",
        err.response?.data || err.message
      );

      setMessage(
        err.response?.data?.message ||
        "Failed to send appointment request."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!doctor) {
    return <p className="loading-text">Loading doctor info...</p>;
  }

  return (
    <div className="book-appointment-container">
      <div className="doctor-info-card">
        <h2>Book Appointment with Dr. {doctor.name}</h2>

        <p>
          <strong>Specialization:</strong>{" "}
          {doctor.specialization || "N/A"}
        </p>

        <p>
          <strong>Location:</strong>{" "}
          {doctor.location || "N/A"}
        </p>
      </div>

      <div className="appointment-form">
        <label>
          Date:
          <input
            type="date"
            min={new Date().toISOString().split("T")[0]}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            disabled={submitting}
          />
        </label>

        <label>
          Time:
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            disabled={submitting}
          />
        </label>

        <label>
          Upload Prescription (optional):
          <input
            id="prescriptionFile"
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={handlePrescriptionChange}
            disabled={submitting}
          />
        </label>

        {prescription && (
          <p className="message-text">
            Selected file: {prescription.name}
          </p>
        )}

        <button
          onClick={handleBook}
          disabled={submitting}
        >
          {submitting ? "Submitting..." : "Book Appointment"}
        </button>
      </div>

      {message && (
        <p className="message-text" role="status">
          {message}
        </p>
      )}

      <p>
        <strong>
          For Demonstration Only — Not for Real Medical Use.
        </strong>
      </p>
    </div>
  );
};

export default BookAppointment;
