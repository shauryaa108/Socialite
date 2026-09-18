# Socialite

Socialite is a full-stack social media web application built using **React, Node.js, Express.js, and MongoDB**.

## Features

- 🔐 JWT-based user authentication
- 👤 User registration, login & profiles
- 📝 Create and manage posts
- 🖼️ Image & video uploads using Cloudinary
- ❤️ Like and unlike posts
- 💬 Comment on posts
- 🔒 Protected API routes
- 💾 Persistent data storage with MongoDB

## Tech Stack

**Frontend:** React, JavaScript

**Backend:** Node.js, Express.js, MongoDB, Mongoose

**Authentication:** JWT

**Media Storage:** Cloudinary

## Architecture

```text
React Frontend
      │
      │ REST API
      ▼
Node.js + Express Backend
      │
      ├── JWT Authentication
      ├── Users
      ├── Posts
      ├── Likes
      └── Comments
      │
      ├──────────────► MongoDB
      │
      └──────────────► Cloudinary
                       Images / Videos
```

## Project Structure

```text
Socialite/
├── backend/
├── frontend/
├── package.json
└── README.md
```

## Installation

Clone the repository:

```bash
git clone https://github.com/shauryaa108/Socialite.git
cd Socialite
```

### Backend

```bash
cd backend
npm install
npm start
```

### Frontend

```bash
cd frontend
npm install
npm start
```

## Environment Variables

Create a `.env` file inside the backend directory:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

## Author

**Shaurya**

GitHub: https://github.com/shauryaa108

## License

This project was developed as a personal full-stack development project.
