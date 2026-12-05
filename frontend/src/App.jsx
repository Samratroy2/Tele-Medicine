
import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

// Components
import Navbar from "./components/Navbar";
import PrivateRoute from "./components/PrivateRoute";

// Pages
import Doctors from "./pages/Doctors";
import DoctorDetail from "./pages/DoctorDetail";
import BookAppointment from "./pages/BookAppointment";
import DoctorAppointments from "./pages/DoctorAppointments";
import MyAppointments from "./pages/MyAppointments";
import Patients from "./pages/Patients";
import PatientDetails from "./pages/PatientDetails";
import Pharmacists from "./pages/Pharmacists";
import PharmacistsDetails from "./pages/PharmacistsDetails";
import Profile from "./pages/Profile";
import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import AdminPanel from "./pages/AdminPanel";
import MedicineSearch from "./pages/MedicineSearch";
import Signup from "./pages/Signup";

export default function App() {
  return (
    <BrowserRouter>
      <Navbar />

      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* All Authenticated Users */}
        <Route
          path="/"
          element={
            <PrivateRoute>
              <Doctors />
            </PrivateRoute>
          }
        />

        <Route
          path="/doctors"
          element={
            <PrivateRoute>
              <Doctors />
            </PrivateRoute>
          }
        />

        <Route
          path="/doctors/:id"
          element={
            <PrivateRoute>
              <DoctorDetail />
            </PrivateRoute>
          }
        />

        <Route
          path="/profile"
          element={
            <PrivateRoute>
              <Profile />
            </PrivateRoute>
          }
        />

        <Route
          path="/book-appointment/:doctorId"
          element={
            <PrivateRoute>
              <BookAppointment />
            </PrivateRoute>
          }
        />

        <Route
          path="/my-appointments"
          element={
            <PrivateRoute>
              <MyAppointments />
            </PrivateRoute>
          }
        />

        <Route
          path="/doctor/appointments"
          element={
            <PrivateRoute>
              <DoctorAppointments />
            </PrivateRoute>
          }
        />

        <Route
          path="/patients"
          element={
            <PrivateRoute>
              <Patients />
            </PrivateRoute>
          }
        />

        <Route
          path="/patients/:id"
          element={
            <PrivateRoute>
              <PatientDetails />
            </PrivateRoute>
          }
        />

        <Route
          path="/pharmacists"
          element={
            <PrivateRoute>
              <Pharmacists />
            </PrivateRoute>
          }
        />

        <Route
          path="/pharmacists/:userId"
          element={
            <PrivateRoute>
              <PharmacistsDetails />
            </PrivateRoute>
          }
        />

        <Route
          path="/search-medicine"
          element={
            <PrivateRoute>
              <MedicineSearch />
            </PrivateRoute>
          }
        />

        {/* Admin Panel - Admin Only */}
        <Route
          path="/admin"
          element={
            <PrivateRoute allowedRoles={["admin"]}>
              <AdminPanel />
            </PrivateRoute>
          }
        />

        {/* Unknown Routes */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
