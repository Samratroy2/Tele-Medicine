
import { useEffect, useState } from 'react';
import axios from 'axios';
import DoctorCard from '../components/DoctorCard';
import { useAuth } from '../contexts/AuthContext';
import './Doctors.css';
import API_URL from "../config";

export default function Doctors() {
  const { user: currentUser } = useAuth();

  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const res = await axios.get(`${API_URL}/api/doctors`);

        if (Array.isArray(res.data)) {
          console.log("Doctor data:", res.data);
          console.log(
            "Doctor IDs:",
            res.data.map((doctor) => ({
              userId: doctor.userId,
              _id: doctor._id,
              name: doctor.name
            }))
          );

          setDoctors(res.data);
        }

        else {
          setDoctors([]);
          setError('Invalid response from server');
        }
      } catch (err) {
        console.error(err);
        setError('Failed to load doctors');
      } finally {
        setLoading(false);
      }
    };

    fetchDoctors();
  }, []);

  if (loading) return <p>Loading doctors...</p>;
  if (error) return <p style={{ color: 'red' }}>{error}</p>;
  if (!doctors.length) return <p>No doctors found.</p>;

  return (
    <div className="doctors-page">
      <h1>All Doctors</h1>

      <div className="doctors-grid">
        {doctors.map((doctor, index) => (
          <DoctorCard
            key={doctor.userId || doctor.email || `doctor-${index}`}
            doctor={doctor}
            currentUser={currentUser}
          />
        ))}
      </div>
    </div>
  );
}
