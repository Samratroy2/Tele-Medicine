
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

export default function App() {
  return (
    <BrowserRouter>
      <Navbar />

      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<Login />} />

        {/* Public registration is disabled */}
        <Route
          path="/signup"
          element={<Navigate to="/login" replace />}
        />

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        <Route
          path="/reset-password"
          element={<ResetPassword />}
        />

        {/* Common Routes - All authenticated users */}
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

        {/* Patient Routes */}
        <Route
          path="/book-appointment/:doctorId"
          element={
            <PrivateRoute allowedRoles={["patient"]}>
              <BookAppointment />
            </PrivateRoute>
          }
        />

        <Route
          path="/my-appointments"
          element={
            <PrivateRoute allowedRoles={["patient"]}>
              <MyAppointments />
            </PrivateRoute>
          }
        />

        {/* Doctor Routes */}
        <Route
          path="/doctor/appointments"
          element={
            <PrivateRoute allowedRoles={["doctor"]}>
              <DoctorAppointments />
            </PrivateRoute>
          }
        />

        {/* Admin and Doctor Routes */}
        <Route
          path="/patients"
          element={
            <PrivateRoute allowedRoles={["admin", "doctor"]}>
              <Patients />
            </PrivateRoute>
          }
        />

        <Route
          path="/patients/:id"
          element={
            <PrivateRoute allowedRoles={["admin", "doctor"]}>
              <PatientDetails />
            </PrivateRoute>
          }
        />

        {/* Admin and Pharmacist Routes */}
        <Route
          path="/pharmacists"
          element={
            <PrivateRoute allowedRoles={["admin", "pharmacist"]}>
              <Pharmacists />
            </PrivateRoute>
          }
        />

        <Route
          path="/pharmacists/:userId"
          element={
            <PrivateRoute allowedRoles={["admin", "pharmacist"]}>
              <PharmacistsDetails />
            </PrivateRoute>
          }
        />

        {/* Medicine Search */}
        <Route
          path="/search-medicine"
          element={
            <PrivateRoute
              allowedRoles={["admin", "pharmacist", "patient"]}
            >
              <MedicineSearch />
            </PrivateRoute>
          }
        />

        {/* Admin Only */}
        <Route
          path="/admin"
          element={
            <PrivateRoute allowedRoles={["admin"]}>
              <AdminPanel />
            </PrivateRoute>
          }
        />

        {/* Unknown routes */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
