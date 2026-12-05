
import React, { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "../contexts/AuthContext";
import "./AdminPanel.css";
import API_URL from "../config";

const PROTECTED_DEMO_IDS = [
  "demo_admin",
  "demo_doctor",
  "demo_patient",
  "demo_pharmacist",
];

function AdminProfileImage({ image, name, token }) {
  const [imageUrl, setImageUrl] = useState(null);

  useEffect(() => {
    let cancelled = false;
    let objectUrl = null;

    const loadImage = async () => {
      if (!image) {
        setImageUrl(null);
        return;
      }

      try {
        if (/^[a-fA-F0-9]{24}$/.test(image)) {
          if (!token) {
            setImageUrl(null);
            return;
          }

          const response = await axios.get(
            `${API_URL}/api/profile-images/private/${image}`,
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

        let url;

        if (image.startsWith("http")) {
          url = image;
        } else if (image.startsWith("/")) {
          url = `${API_URL}${encodeURI(image)}`;
        } else {
          url = `${API_URL}/uploads/${encodeURIComponent(image)}`;
        }

        if (!cancelled) {
          setImageUrl(url);
        }
      } catch (error) {
        console.error(
          "Admin profile image error:",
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
  }, [image, token]);

  if (!imageUrl) return "N/A";

  return (
    <img
      src={imageUrl}
      alt={`${name || "User"} profile`}
      onError={() => setImageUrl(null)}
    />
  );
}

export default function AdminPanel() {
  const { token } = useAuth();

  const [users, setUsers] = useState([]);
  const [pendingUsers, setPendingUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pendingLoading, setPendingLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState("");

  const authConfig = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  // Fetch all users
  const fetchUsers = async () => {
    const response = await axios.get(
      `${API_URL}/api/admin/users`,
      authConfig
    );

    setUsers(Array.isArray(response.data) ? response.data : []);
  };

  // Fetch pending doctor and pharmacist registrations
  const fetchPendingUsers = async () => {
    const response = await axios.get(
      `${API_URL}/api/admin/pending-approvals`,
      authConfig
    );

    setPendingUsers(
      Array.isArray(response.data.users)
        ? response.data.users
        : []
    );
  };

  useEffect(() => {
    let cancelled = false;

    if (!token) {
      setError("Please log in again as an administrator.");
      setLoading(false);
      setPendingLoading(false);
      return;
    }

    const loadData = async () => {
      try {
        await fetchUsers();
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message ||
            "Failed to load users."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }

      try {
        await fetchPendingUsers();
      } catch (err) {
        if (!cancelled) {
          console.error(
            "Pending registrations error:",
            err.response?.data || err.message
          );
        }
      } finally {
        if (!cancelled) {
          setPendingLoading(false);
        }
      }
    };

    loadData();

    return () => {
      cancelled = true;
    };
  }, [token]);

  // Approve or reject a registration
  const handleApproval = async (user, action) => {
    const actionText =
      action === "approve" ? "approve" : "reject";

    const confirmed = window.confirm(
      `Are you sure you want to ${actionText} ${user.name}'s ${user.role} registration?`
    );

    if (!confirmed) return;

    setActionLoading(user.userId);

    try {
      await axios.patch(
        `${API_URL}/api/admin/${action}/${encodeURIComponent(user.userId)}`,
        {},
        authConfig
      );

      alert(
        action === "approve"
          ? "Registration approved successfully."
          : "Registration rejected successfully."
      );

      await Promise.all([
        fetchUsers(),
        fetchPendingUsers(),
      ]);
    } catch (err) {
      alert(
        err.response?.data?.message ||
        `Failed to ${actionText} registration.`
      );
    } finally {
      setActionLoading("");
    }
  };

  // Delete user
  const deleteUser = async (userId) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete user ${userId}?`
    );

    if (!confirmed) return;

    try {
      await axios.delete(
        `${API_URL}/api/admin/users/${encodeURIComponent(userId)}`,
        authConfig
      );

      setUsers((previousUsers) =>
        previousUsers.filter(
          (user) => user.userId !== userId
        )
      );

      alert("User deleted successfully.");
    } catch (err) {
      alert(
        err.response?.data?.message ||
        "Failed to delete user."
      );
    }
  };

  if (loading) {
    return (
      <p className="admin-panel-loading">
        Loading users...
      </p>
    );
  }

  if (error) {
    return (
      <p className="admin-panel-error">
        {error}
      </p>
    );
  }

  return (
    <div className="admin-panel-container">
      <h1>Admin Panel</h1>

      <p>
        For Demonstration Only — Not for Real Medical Use.
      </p>

      {/* PENDING APPROVALS */}
      <section className="admin-approval-section">
        <h2>Pending Doctor & Pharmacist Approvals</h2>

        {pendingLoading ? (
          <p>Loading pending registrations...</p>
        ) : pendingUsers.length === 0 ? (
          <p>No pending registrations.</p>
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
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {pendingUsers.map((user) => (
                  <tr key={user.userId}>
                    <td>{user.name}</td>
                    <td>{user.email}</td>
                    <td>{user.userId}</td>
                    <td>{user.role}</td>
                    <td>{user.gender || "N/A"}</td>

                    <td>
                      <AdminProfileImage
                        image={user.image}
                        name={user.name}
                        token={token}
                      />
                    </td>

                    <td>Pending</td>

                    <td>
                      <button
                        disabled={actionLoading === user.userId}
                        onClick={() =>
                          handleApproval(user, "approve")
                        }
                      >
                        {actionLoading === user.userId
                          ? "Processing..."
                          : "Approve"}
                      </button>

                      <button
                        disabled={actionLoading === user.userId}
                        onClick={() =>
                          handleApproval(user, "reject")
                        }
                      >
                        Reject
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ALL USERS */}
      <section>
        <h2>All Registered Users</h2>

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
                  <th>Status</th>
                  <th>Profile Photo</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {users.map((user) => {
                  const protectedAccount =
                    PROTECTED_DEMO_IDS.includes(user.userId) ||
                    user.role === "admin";

                  return (
                    <tr key={user.userId}>
                      <td>{user.name}</td>
                      <td>{user.email}</td>
                      <td>{user.userId}</td>
                      <td>{user.role}</td>
                      <td>{user.gender || "N/A"}</td>
                      <td>{user.status || "N/A"}</td>

                      <td>
                        <AdminProfileImage
                          image={user.image}
                          name={user.name}
                          token={token}
                        />
                      </td>

                      <td>
                        {protectedAccount ? (
                          <span>Protected</span>
                        ) : (
                          <button
                            onClick={() =>
                              deleteUser(user.userId)
                            }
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
      </section>
    </div>
  );
}
