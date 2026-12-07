# SkillSync

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-Frontend-646CFF?logo=vite&logoColor=white)
![Redux Toolkit](https://img.shields.io/badge/Redux_Toolkit-State-764ABC?logo=redux&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Backend-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-API-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Database-47A248?logo=mongodb&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-Authentication-000000?logo=jsonwebtokens&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-Chat-010101?logo=socket.io&logoColor=white)

SkillSync is a peer-to-peer skill exchange platform for college students. Every student can use the same account to learn a skill and share skills they know. One-way exchanges use credits, and students can coordinate learning through private chat.

## The problem

Many college students want practical help with a new skill, while expensive courses can be difficult to afford. At the same time, students already have knowledge they could share, but often lack a simple way to find the right peer. SkillSync provides a credit-based way to learn from and mentor one another through peer knowledge sharing.

## Motivation and objectives

The project explores how students can exchange practical knowledge with peers instead of relying only on costly courses. Its objectives are to:

- Help students discover peers who offer a skill they want to learn.
- Let each student both request learning and offer their own skills from one account.
- Use clear request, confirmation, and credit steps to support accountable exchanges.
- Keep coordination, feedback, and exchange history together in one application.

### Benefits for college students

- Find a peer offering a specific skill through manual search.
- Learn through a focused, one-way exchange with one skill partner at a time.
- Share skills and receive a credit after a completed exchange.
- Coordinate through private chat and review completed exchanges.

## Example: learning React with Java credits

Each new account starts with **3 credits**. For example, Alex offers Java and Sam requests to learn it. After Alex and Sam both confirm that their exchange is complete, Alex earns the one reserved credit. Alex can then spend a credit to request React from Jordan. Sending the React request does not deduct a credit; when Jordan accepts, one credit is reserved from Alex. After Alex and Jordan both confirm completion, the reserved credit transfers to Jordan.

## Features

- Student registration and login with password hashing and JWT authentication.
- Profile editing, including bio, location, profile picture URL, and skills offered or wanted.
- Manual, case-insensitive partial search of students' offered skills. Search does not generate automatic matches.
- One-way exchange requests between a learner and a skill partner.
- Credit reservation, transfer, and refund handled by backend transactions.
- Confirmation from both exchange participants before completion.
- Reviews and ratings after a completed exchange.
- Private exchange chat with message history and real-time Socket.IO messaging.
- Responsive React interface for desktop and mobile.
- Students can coordinate an external session by sharing a meeting link in chat. SkillSync does not provide built-in video calling or meeting creation.

## Technology stack

| Area | Technologies |
| --- | --- |
| Frontend | React, Vite, React Router DOM, Tailwind CSS v4, Lucide React |
| Frontend state and HTTP | Redux Toolkit, React Redux, Axios |
| Real-time chat | Socket.IO client and server |
| Backend | Node.js, Express.js (ES modules) |
| Database | MongoDB and Mongoose |
| Authentication | bcryptjs, JSON Web Tokens, HttpOnly cookies |

## System architecture

```mermaid
flowchart LR
  Browser[React frontend] -->|REST through Axios| Express[Express API]
  Browser <-->|Authenticated events| Socket[Socket.IO chat]
  Express --> Controllers[Controllers]
  Controllers --> Services[Business services]
  Controllers --> Models[Mongoose models]
  Services --> Models
  Socket --> Models
  Models --> MongoDB[(MongoDB)]
```

The frontend is a Vite application in `frontend/`; the Express and Socket.IO server is in `backend/`. REST routes pass requests through authentication middleware where required. Controllers handle HTTP input and responses, while services coordinate exchange, token, skill, and credit operations.

## One-way credit exchange workflow

1. A learner searches manually for a student offering a skill and sends a request. A request costs one credit, but sending it does not deduct credits.
2. The receiving student can accept or reject a pending request. On acceptance, the backend reserves one credit from the learner and records the transaction.
3. Either participant can confirm completion independently. The exchange remains accepted after the first confirmation.
4. After both participants confirm, the backend transfers the reserved credit to the skill partner and marks the exchange completed.
5. If the learner cancels an accepted exchange, the backend refunds the reserved credit. Pending cancellations do not change balances.
6. After completion, the learner can review the skill partner.

Credit balance changes, exchange status updates, and credit transaction records use MongoDB transactions. The exchange rules support one learner and one skill partner; mutual exchanges and zero-credit exchanges are not supported.

## Authentication and refresh sessions

- Passwords are hashed with bcryptjs before storage.
- Access tokens are JWTs valid for 15 minutes and are sent to the frontend for authenticated requests.
- Refresh tokens are JWTs valid for up to 7 days and are stored by the browser in an HttpOnly, SameSite cookie (Secure in production).
- MongoDB stores a SHA-256 hash of each refresh token in a per-login `Session` record, not the raw token. Multiple devices can have separate sessions.
- `POST /api/auth/refresh` verifies and rotates the refresh token while keeping the original session expiry. The cookie is updated with the remaining session lifetime.
- Logout removes only the session associated with that browser's refresh token and clears its cookie.
- The frontend keeps the current user and access token in Redux memory. Its Axios interceptors attach the access token and request a refresh after an eligible protected request receives a 401. App startup also attempts session restoration with the refresh cookie.

## Project structure

```text
SkillSync/
├── .gitignore
├── README.md
├── backend/
│   ├── config/                 # MongoDB connection
│   ├── controllers/            # Auth, users, skills, search, exchanges, credits, chat, reviews
│   ├── middleware/             # Access-token verification
│   ├── models/                 # User, Exchange, Session, CreditTransaction, Message, Review
│   ├── routes/                 # Express API routers
│   ├── services/               # Token, skill, exchange, and credit operations
│   ├── sockets/                # Authenticated real-time chat
│   ├── utils/                  # Token, cookie, skill, and exchange utilities
│   ├── validators/             # Profile, skill, and exchange request validation
│   ├── server.js
│   ├── package.json
│   └── package-lock.json
└── frontend/
    ├── src/
    │   ├── components/
    │   ├── layouts/
    │   ├── pages/
    │   ├── redux/
    │   ├── services/
    │   ├── App.jsx
    │   └── main.jsx
    ├── .env.example
    ├── vite.config.js
    ├── package.json
    └── package-lock.json
```

## REST API

There are 24 `/api` REST endpoints. Protected endpoints require an `Authorization: Bearer <access-token>` header. Signup and login are public; refresh and logout use the refresh-token cookie.

The backend also answers `GET /` with a simple API welcome message; this is separate from the 24 feature endpoints below.

### Authentication — `/api/auth`

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/signup` | Create an account and start a session |
| POST | `/login` | Verify credentials and start a session |
| POST | `/refresh` | Rotate the refresh token and return a new access token |
| POST | `/logout` | Revoke this browser's session and clear its cookie |

### User profile — `/api/users`

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/profile` | Read the authenticated user's profile |
| `PATCH` | `/profile` | Update allowed profile fields |


### Skills — `/api/skills`

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/` | Read offered and wanted skills |
| POST | `/offered` | Add an offered skill |
| POST | `/wanted` | Add a wanted skill |
| PATCH | `/:type/:skillId` | Rename an embedded skill |
| DELETE | `/:type/:skillId` | Remove an embedded skill |

### Manual search — `/api/search`

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/?skill=React` | Search other students by a partial offered-skill name |

### Exchanges — `/api/exchanges`

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/` | Create a one-way request |
| GET | `/sent` | List requests sent by the authenticated student |
| GET | `/received` | List requests received by the authenticated student |
| PATCH | `/:id/accept` | Accept a pending request and reserve the learner's credit |
| PATCH | `/:id/reject` | Reject a pending request |
| PATCH | `/:id/cancel` | Cancel a permitted request; refund an accepted reservation |
| PATCH | `/:id/complete` | Submit this participant's completion confirmation |

### Credits — `/api/credits`

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/balance` | Read the authenticated student's credit balance |
| GET | `/history` | Read the student's credit transactions |

### Chat history — `/api/chat`

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/:exchangeId/messages` | Read messages for an exchange the student participates in |

### Reviews — `/api/reviews`

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/` | Submit a review for a completed exchange as its learner |
| GET | `/:teacherId` | Read a skill partner's reviews and rating summary |

## Real-time chat

The frontend connects to the Socket.IO server using the current access token. The backend verifies the token during the handshake and checks exchange participation before joining a private room or saving a message. `joinRoom` joins an exchange conversation; `sendMessage` saves text to MongoDB and the server broadcasts the saved message as `receiveMessage` to that room. Messages are limited to 1,000 characters. No video-call signaling or recording feature is included.

## Local setup

### Requirements

- Node.js and npm.
- MongoDB local replica set or MongoDB Atlas. Exchange credit operations use MongoDB transactions, which require a replica-set-capable MongoDB deployment.

### 1. Configure the backend

Create `backend/.env` with your own local values. Keep this file private and do not commit it:

```dotenv
PORT=5000

MONGO_URI=your_mongodb_connection_string

ACCESS_TOKEN_SECRET=replace_with_a_long_random_access_secret
REFRESH_TOKEN_SECRET=replace_with_a_different_long_random_refresh_secret

NODE_ENV=development
```

The backend currently reads `MONGO_URI`, `PORT`, `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET`, and `NODE_ENV`. There is no backend `.env.example` file yet.

### 2. Install and start the backend

```bash
cd backend
npm ci
npm run dev
```

The API defaults to `http://localhost:5000`. The backend's current Express CORS setting allows the Vite development origin `http://localhost:5173` with credentials.

### 3. Configure and start the frontend

Copy `frontend/.env.example` to `frontend/.env` and set:

```dotenv
VITE_API_URL=http://localhost:5000/api
```

Then, in a second terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). Other useful frontend commands are `npm run lint` and `npm run build`.

## Current limitations and deployment status

- Skill discovery is manual search; the application does not automatically match students.
- There is no email OTP verification, password-reset flow, built-in video calling, meeting-link generation, or video recording.
- Students arrange external or in-person sessions themselves and can share a meeting link in chat.
- Deployment has not been configured or verified. No live URL or screenshots are provided. Production hosting still needs environment variables, production CORS/origin settings, and a frontend hosting or static-serving setup.

### Future scope (not implemented)

- Add account email verification and password recovery.
- Explore optional session-planning tools for students coordinating an exchange.
- Configure and verify a production deployment with environment-specific origins and hosting settings.

## Security note

Do not commit `.env` files, access/refresh secrets, database credentials, or private keys. Use the safe placeholders above for setup examples and configure real values only in your local environment or hosting provider's secret settings.
