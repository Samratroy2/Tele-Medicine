
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../contexts/AuthContext";
import "./PatientsDetails.css";
import API_URL from "../config";

function PatientProfileImage({ patient, token }) {
  const [imageUrl, setImageUrl] = useState(null);

  useEffect(() => {
    let cancelled = false;
    let objectUrl = null;

    const loadImage = async () => {
      if (!patient?.image) {
        setImageUrl(null);
        return;
      }

      try {
        // GridFS private image using JWT Bearer token
        if (/^[a-fA-F0-9]{24}$/.test(patient.image)) {
          if (!token) {
            setImageUrl(null);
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
            setImageUrl(objectUrl);
          } else {
            URL.revokeObjectURL(objectUrl);
          }

          return;
        }

        // Legacy and external images
        let url;

        if (patient.image.startsWith("http")) {
          url = patient.image;
        } else if (patient.image.startsWith("/")) {
          url = `${API_URL}${encodeURI(patient.image)}`;
        } else {
          url = `${API_URL}/uploads/${encodeURIComponent(patient.image)}`;
        }

        if (!cancelled) {
          setImageUrl(url);
        }
      } catch (error) {
        console.error(
          "Patient image loading failed:",
          error.response?.data || error.message
        );

        if (!cancelled) {
          setImageUrl(null);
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
  }, [patient?.image, token]);

  if (!imageUrl) return null;

  return (
    <img
      src={imageUrl}
      alt={patient.name || "Patient"}
      className="patient-card-photo"
      onError={() => setImageUrl(null)}
    />
  );
}

export default function Patients() {
  const { token } = useAuth();

  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    if (!token) {
      setError("Please log in again.");
      setLoading(false);
      return;
    }

    const fetchPatients = async () => {
      try {
        const res = await axios.get(
          `${API_URL}/api/patients`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!cancelled) {
          if (Array.isArray(res.data)) {
            setPatients(res.data);
          } else {
            setPatients([]);
            setError("Invalid response from server");
          }
        }
      } catch (err) {
        console.error(
          "Error fetching patients:",
          err.response?.data || err.message
        );

        if (!cancelled) {
          setError(
            err.response?.data?.message ||
            "Failed to load patients"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchPatients();

    return () => {
      cancelled = true;
    };
  }, [token]);

  if (loading) return <p>Loading patients...</p>;

  if (error) {
    return <p style={{ color: "red" }}>{error}</p>;
  }

  if (!patients.length) {
    return <p>No patients found.</p>;
  }

  return (
    <div className="patients-page">
      <h1>All Patients</h1>

      <div className="patients-grid">
        {patients.map((patient, index) => (
          <Link
            to={`/patients/${patient.userId}`}
            key={patient.userId || index}
            className="patient-card"
          >
            <PatientProfileImage
              patient={patient}
              token={token}
            />

            <h3>{patient.name || "N/A"}</h3>

            <p>
              <strong>Age:</strong> {patient.age ?? "N/A"}
            </p>

            <p>
              <strong>Location:</strong> {patient.location || "N/A"}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
