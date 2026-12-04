
import React, { useEffect, useState } from "react";
import axios from "axios";
import "./AdminPanel.css";

const API_URL = "http://localhost:5000";

const PROTECTED_DEMO_IDS = [
  "demo_admin",
  "demo_doctor",
  "demo_patient",
  "demo_pharmacist",
];

export default function AdminPanel() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const token = localStorage.getItem("token");

  useEffect(() => {
    const fetchUsers = async () => {
      if (!token) {
        setError("You are not logged in.");
        setLoading(false);
        return;
      }

      try {
        const response = await axios.get(
          `${API_URL}/api/admin/users`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        setUsers(Array.isArray(response.data) ? response.data : []);
      } catch (err) {
        if (err.response?.status === 403) {
          setError("Access denied. Administrator access required.");
        } else {
          setError(
            err.response?.data?.message || "Failed to load users."
          );
        }
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, [token]);

  const deleteUser = async (userId) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete user ${userId}?`
    );

    if (!confirmed) return;

    try {
      await axios.delete(
        `${API_URL}/api/admin/users/${encodeURIComponent(userId)}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setUsers((previousUsers) =>
        previousUsers.filter((user) => user.userId !== userId)
      );

      alert("User deleted successfully.");
    } catch (err) {
      alert(
        err.response?.data?.message || "Failed to delete user."
      );
    }
  };

  if (loading) {
    return <p className="admin-panel-loading">Loading users...</p>;
  }

  if (error) {
    return <p className="admin-panel-error">{error}</p>;
  }

  return (
    <div className="admin-panel-container">
      <h1>Admin Panel - All Users</h1>

      <p>For Demonstration Only — Not for Real Medical Use.</p>

      {users.length === 0 ? (
        <p>No users found.</p>
      ) : (
        <div className="table-wrapper">
          <table className="admin-panel-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>User ID</th>
                <th>Role</th>
                <th>Gender</th>
                <th>Profile Photo</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {users.map((user) => {
                const protectedAccount =
                  PROTECTED_DEMO_IDS.includes(user.userId) ||
                  user.role === "admin";

                const imageName = user.image
                  ? user.image.split("/").pop()
                  : "";

                return (
                  <tr key={user.userId}>
                    <td>{user.name}</td>
                    <td>{user.email}</td>
                    <td>{user.userId}</td>
                    <td>{user.role}</td>
                    <td>{user.gender || "N/A"}</td>

                    <td>
                      {imageName ? (
                        <img
                          src={`${API_URL}/uploads/${encodeURIComponent(imageName)}`}
                          alt="Profile"
                        />
                      ) : (
                        "N/A"
                      )}
                    </td>

                    <td>
                      {protectedAccount ? (
                        <span>Protected</span>
                      ) : (
                        <button
                          onClick={() => deleteUser(user.userId)}
                        >
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
