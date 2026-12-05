
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import './PharmacistCard.css';
import API_URL from "../config";

export default function PharmacistCard({ pharmacist }) {
  const [imgSrc, setImgSrc] = useState(null);

  useEffect(() => {
    let cancelled = false;
    let objectUrl = null;

    const loadImage = async () => {
      if (!pharmacist?.image) {
        setImgSrc(null);
        return;
      }

      try {
        // GridFS ObjectId
        if (/^[a-fA-F0-9]{24}$/.test(pharmacist.image)) {
          const response = await fetch(
            `${API_URL}/api/profile-images/public/${pharmacist.image}`
          );

          if (!response.ok) {
            throw new Error('Unable to load pharmacist image');
          }

          const blob = await response.blob();
          objectUrl = URL.createObjectURL(blob);

          if (!cancelled) {
            setImgSrc(objectUrl);
          }

          return;
        }

        // Legacy and external images
        let url;

        if (pharmacist.image.startsWith('http')) {
          url = pharmacist.image;
        } else if (pharmacist.image.startsWith('/')) {
          url = `${API_URL}${encodeURI(pharmacist.image)}`;
        } else {
          url = `${API_URL}/uploads/${encodeURIComponent(pharmacist.image)}`;
        }

        if (!cancelled) {
          setImgSrc(url);
        }
      } catch (error) {
        console.error('Pharmacist image loading failed:', error.message);

        if (!cancelled) {
          setImgSrc(null);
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
  }, [pharmacist?.image]);

  return (
    <div className="pharmacist-card">
      {imgSrc && (
        <img
          src={imgSrc}
          alt={pharmacist.name || 'Pharmacist'}
          className="pharmacist-card-image"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
      )}

      <div className="pharmacist-card-info">
        <h3>{pharmacist.name || 'N/A'}</h3>

        <p>
          <strong>Pharmacy:</strong> {pharmacist.pharmacyName || 'N/A'}
        </p>

        <p>
          <strong>Location:</strong> {pharmacist.location || 'N/A'}
        </p>

        <Link
          to={`/pharmacists/${pharmacist.userId}`}
          className="view-profile-link"
        >
          View Profile
        </Link>
      </div>
    </div>
  );
}
