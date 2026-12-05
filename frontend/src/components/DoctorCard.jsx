
import { Link, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import './DoctorCard.css';
import API_URL from "../config";

export default function DoctorCard({ doctor, currentUser }) {
  const defaultImage = `${API_URL}/uploads/default-doctor.png`;
  const [imgSrc, setImgSrc] = useState(defaultImage);
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    let objectUrl = null;

    const loadDoctorImage = async () => {
      if (!doctor?.image) {
        setImgSrc(defaultImage);
        return;
      }

      try {
        let url;

        if (/^[a-fA-F0-9]{24}$/.test(doctor.image)) {
          // New GridFS image
          url = `${API_URL}/api/profile-images/public/${doctor.image}`;
        } else if (doctor.image.startsWith('http')) {
          // Existing external image
          url = doctor.image;
        } else if (doctor.image.startsWith('/uploads/')) {
          // Legacy local image
          url = `${API_URL}${doctor.image}`;
        } else {
          url = `${API_URL}/uploads/${encodeURIComponent(doctor.image)}`;
        }

        if (/^[a-fA-F0-9]{24}$/.test(doctor.image)) {
          const response = await fetch(url);

          if (!response.ok) {
            throw new Error('Unable to load doctor image');
          }

          const blob = await response.blob();
          objectUrl = URL.createObjectURL(blob);

          if (!cancelled) {
            setImgSrc(objectUrl);
          }
        } else {
          const image = new Image();

          image.onload = () => {
            if (!cancelled) setImgSrc(url);
          };

          image.onerror = () => {
            if (!cancelled) setImgSrc(defaultImage);
          };

          image.src = url;
        }
      } catch (error) {
        console.error('Doctor image loading failed:', error.message);

        if (!cancelled) {
          setImgSrc(defaultImage);
        }
      }
    };

    loadDoctorImage();

    return () => {
      cancelled = true;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [doctor?.image]);

  const handleBookAppointment = () => {
    navigate(`/book-appointment/${doctor.userId}`);
  };

  return (
    <div className="doctor-card">
      <img
        src={imgSrc}
        alt={doctor.name || 'Doctor'}
        className="doctor-card-image"
        onError={(e) => {
          e.currentTarget.onerror = null;
          e.currentTarget.src = defaultImage;
        }}
      />

      <div className="doctor-card-info">
        <h2>{doctor.name}</h2>

        {doctor.specialization && (
          <p>Specialization: {doctor.specialization}</p>
        )}

        {doctor.experience !== undefined && (
          <p>Experience: {doctor.experience} yrs</p>
        )}

        {doctor.rating !== undefined && (
          <p>Rating: {doctor.rating}</p>
        )}

        <Link to={`/doctors/${doctor.userId}`}>
          View Details
        </Link>

        {currentUser?.role === 'patient' &&
          currentUser.userId !== doctor.userId && (
            <button onClick={handleBookAppointment}>
              Book Appointment
            </button>
          )}
      </div>
    </div>
  );
}
