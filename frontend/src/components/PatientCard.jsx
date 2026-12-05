
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "../contexts/AuthContext";
import "./PatientCard.css";
import API_URL from "../config";

export default function PatientCard({ patient }) {
  const { token } = useAuth();
  const [imageUrl, setImageUrl] = useState(null);

  useEffect(() => {
    let cancelled = false;
    let objectUrl = null;

    const loadPatientImage = async () => {
      if (!patient?.image) {
        setImageUrl(null);
        return;
      }

      try {
        let url;

        if (/^[a-fA-F0-9]{24}$/.test(patient.image)) {
          // Private GridFS image using JWT Bearer token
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

    loadPatientImage();

    return () => {
      cancelled = true;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [patient?.image, token]);

  return (
    <div className="patient-card">
      {imageUrl && (
        <img
          src={imageUrl}
          alt={patient.name || "Patient"}
          className="patient-card-image"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
      )}

      <div className="patient-card-info">
        <h2 className="patient-card-name">
          {patient.name || "N/A"}
        </h2>

        <p>
          <strong>Age:</strong> {patient.age ?? "N/A"}
        </p>

        <p>
          <strong>Location:</strong> {patient.location || "N/A"}
        </p>

        <p>
          <strong>Contact:</strong> {patient.contact || "N/A"}
        </p>

        <p>
          <strong>Medical History:</strong>{" "}
          {patient.medicalHistory?.join(", ") || "N/A"}
        </p>

        <Link
          to={`/patients/${patient.userId}`}
          className="patient-card-link"
        >
          View Profile
        </Link>
      </div>
    </div>
  );
}
