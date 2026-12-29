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

## Setup

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

```bash
cd frontend
npm install
npm run dev
```

Fill in `backend/.env` before starting the backend. Run the backend tests with `npm test`.

## Author

**Shaurya**

GitHub: https://github.com/shauryaa108

## License

This project was developed as a personal full-stack development project.
