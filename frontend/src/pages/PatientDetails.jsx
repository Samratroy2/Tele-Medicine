
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../contexts/AuthContext";
import "./Patients.css";
import API_URL from "../config";

export default function PatientsDetails() {
  const { id } = useParams();
  const { token } = useAuth();

  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [photoUrl, setPhotoUrl] = useState(null);

  // Fetch patient details using JWT Bearer token
  useEffect(() => {
    let cancelled = false;

    if (!id) {
      setError("Invalid patient ID");
      setLoading(false);
      return;
    }

    if (!token) {
      setError("Please log in again.");
      setLoading(false);
      return;
    }

    const fetchPatient = async () => {
      try {
        const res = await axios.get(
          `${API_URL}/api/patients/${encodeURIComponent(id)}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!cancelled) {
          setPatient(res.data);
        }
      } catch (err) {
        console.error(
          "Error fetching patient:",
          err.response?.data || err.message
        );

        if (!cancelled) {
          setError(
            err.response?.data?.message ||
            "Failed to load patient details"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchPatient();

    return () => {
      cancelled = true;
    };
  }, [id, token]);

  // Load patient profile image
  useEffect(() => {
    let cancelled = false;
    let objectUrl = null;

    const loadPatientImage = async () => {
      if (!patient?.image) {
        setPhotoUrl(null);
        return;
      }

      try {
        // GridFS private image using JWT Bearer token
        if (/^[a-fA-F0-9]{24}$/.test(patient.image)) {
          if (!token) {
            setPhotoUrl(null);
            return;
          }

          const response = await axios.get(
            `${API_URL}/api/profile-images/private/${patient.image}`,
            {
              responseType: "blob",
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );

          objectUrl = URL.createObjectURL(response.data);

          if (!cancelled) {
            setPhotoUrl(objectUrl);
          } else {
            URL.revokeObjectURL(objectUrl);
          }

          return;
        }

        // Legacy or external image
        let url;

        if (patient.image.startsWith("http")) {
          url = patient.image;
        } else if (patient.image.startsWith("/")) {
          url = `${API_URL}${encodeURI(patient.image)}`;
        } else {
          url = `${API_URL}/uploads/${encodeURIComponent(patient.image)}`;
        }

        if (!cancelled) {
          setPhotoUrl(url);
        }
      } catch (err) {
        console.error(
          "Patient profile image loading failed:",
          err.response?.data || err.message
        );

        if (!cancelled) {
          setPhotoUrl(null);
        }
      }
    };

    loadPatientImage();

    return () => {
      cancelled = true;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [patient?.image, token]);

  if (loading) return <p>Loading patient details...</p>;
  if (error) return <p style={{ color: "red" }}>{error}</p>;
  if (!patient) return <p>Patient not found.</p>;

  return (
    <div className="patient-details-page">
      <Link to="/patients" className="back-link">
        ← Back to Patients
      </Link>

      <h1>{patient.name}</h1>

      <div className="patient-info">
        <p><strong>User ID:</strong> {patient.userId}</p>
        <p><strong>Email:</strong> {patient.email}</p>
        <p><strong>Role:</strong> {patient.role}</p>
        <p><strong>Contact:</strong> {patient.contact || "N/A"}</p>
        <p><strong>Location:</strong> {patient.location || "N/A"}</p>

        {photoUrl && (
          <>
            <p><strong>Profile Photo:</strong></p>
            <img
              src={photoUrl}
              alt={patient.name || "Patient"}
              className="patient-photo"
              onError={() => setPhotoUrl(null)}
            />
          </>
        )}

        {patient.medicalHistory?.length > 0 && (
          <div>
            <strong>Medical History:</strong>
            <ul>
              {patient.medicalHistory.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
