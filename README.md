# Tele Medicine – Online Healthcare Platform

A full-stack telemedicine platform that connects patients, doctors, and pharmacists through a single application. It provides doctor discovery, appointment management, pharmacist directories, medicine search, and role-based administration.

## Features

### User Roles

- **Admin:** Access to the Admin Panel, user management, and platform administration.
- **Doctor:** Browse doctors and pharmacists, view patient information, and manage appointment requests.
- **Patient:** Browse doctors and pharmacists, book appointments, and view personal appointments.
- **Pharmacist:** Manage pharmacist profile information and search medicines.

### Main Functionalities

- User registration and login
- JWT-based authentication
- Role-based access control
- Doctor directory and profile details
- Patient directory and details
- Pharmacist directory and details
- Appointment booking and management
- Medicine search
- User profile management
- Admin dashboard
- Password recovery and reset

**Access policy:** All authenticated roles can access general application features. Only administrators can access the Admin Panel. Sensitive operations and personal records remain subject to backend authorization.

## Technology Stack

### Frontend
- React.js
- React Router DOM
- Axios
- CSS

### Backend
- Node.js
- Express.js
- JWT Authentication
- REST API

### Database and Storage
- MongoDB
- Mongoose

### Deployment
- Firebase Hosting – Frontend
- Render – Backend

## Project Structure

```text
Tele-Medicine/
│
├── backend/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   ├── config/
│   ├── index.js
│   └── package.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── contexts/
│   │   ├── pages/
│   │   ├── App.jsx
│   │   ├── index.js
│   │   └── config.js
│   └── package.json
│
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Samratroy2/Tele-Medicine.git
cd Tele-Medicine
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the backend directory:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
```

Start the backend:

```bash
npm start
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm start
```

The React application will normally run at:

```text
http://localhost:3000
```

## API Configuration

Update `frontend/src/config.js` to point to your backend:

```javascript
const API_URL = "http://localhost:5000";

export default API_URL;
```

For production, configure it with your deployed backend URL.

## Live Deployment

- **Frontend:** https://telemedicine-6d8e6.web.app
- **Backend:** https://tele-medicine-backend.onrender.com

## Security

- JWT-based authentication
- Protected frontend routes
- Backend authentication middleware
- Role-based authorization
- Admin-only administration endpoints
- Environment variables for sensitive configuration

Never commit `.env` files, database credentials, JWT secrets, or private user data to GitHub.

## Future Enhancements

- Online video consultations
- Electronic prescriptions
- Medicine ordering and delivery
- Payment gateway integration
- Medical report uploads
- Notifications and reminders

## Author

**Samrat Roy**

Computer Science and Engineering

Techno International New Town

GitHub: https://github.com/Samratroy2

---

*Tele Medicine – Connecting Patients, Doctors, and Pharmacists through Technology.*