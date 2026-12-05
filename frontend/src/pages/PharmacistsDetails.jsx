
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import './PharmacistsDetails.css';
import API_URL from "../config";

export default function PharmacistsDetails() {
  const { userId } = useParams();

  const [pharmacist, setPharmacist] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [photoUrl, setPhotoUrl] = useState(null);

  // Fetch pharmacist details
  useEffect(() => {
    let cancelled = false;

    const fetchPharmacist = async () => {
      try {
        const res = await axios.get(
          `${API_URL}/api/pharmacists/${userId}`
        );

        if (!cancelled) {
          setPharmacist(res.data);
        }
      } catch (err) {
        console.error('Error fetching pharmacist details:', err);

        if (!cancelled) {
          setError('Pharmacist not found.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    if (!userId) {
      setError('Invalid pharmacist ID.');
      setLoading(false);
    } else {
      fetchPharmacist();
    }

    return () => {
      cancelled = true;
    };
  }, [userId]);

  // Load pharmacist profile image
  useEffect(() => {
    let cancelled = false;
    let objectUrl = null;

    const loadPharmacistImage = async () => {
      if (!pharmacist?.image) {
        setPhotoUrl(null);
        return;
      }

      try {
        // GridFS public image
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
            setPhotoUrl(objectUrl);
          }

          return;
        }

        // Legacy or external image
        let url;

        if (pharmacist.image.startsWith('http')) {
          url = pharmacist.image;
        } else if (pharmacist.image.startsWith('/')) {
          url = `${API_URL}${encodeURI(pharmacist.image)}`;
        } else {
          url = `${API_URL}/uploads/${encodeURIComponent(pharmacist.image)}`;
        }

        if (!cancelled) {
          setPhotoUrl(url);
        }
      } catch (err) {
        console.error('Pharmacist image loading failed:', err.message);

        if (!cancelled) {
          setPhotoUrl(null);
        }
      }
    };

    loadPharmacistImage();

    return () => {
      cancelled = true;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [pharmacist?.image]);

  if (loading) return <p>Loading pharmacist details...</p>;
  if (error) return <p style={{ color: 'red' }}>{error}</p>;
  if (!pharmacist) return null;

  return (
    <div className="pharmacist-details">
      {photoUrl && (
        <img
          src={photoUrl}
          alt={pharmacist.name || 'Pharmacist'}
          className="pharmacist-details-image"
          onError={() => setPhotoUrl(null)}
        />
      )}

      <h2>{pharmacist.name}</h2>

      <p><strong>Email:</strong> {pharmacist.email}</p>
      <p><strong>Pharmacy:</strong> {pharmacist.pharmacyName || 'N/A'}</p>
      <p><strong>License No:</strong> {pharmacist.licenseNumber || 'N/A'}</p>
      <p><strong>Location:</strong> {pharmacist.location || 'N/A'}</p>
      <p><strong>Address:</strong> {pharmacist.address || 'N/A'}</p>

      <p>
        <strong>Medicines:</strong>{' '}
        {pharmacist.medicines?.length > 0
          ? pharmacist.medicines.join(', ')
          : 'N/A'}
      </p>

      {pharmacist.availability?.length > 0 && (
        <p>
          <strong>Availability:</strong>{' '}
          {pharmacist.availability.join(', ')}
        </p>
      )}
    </div>
  );
}
