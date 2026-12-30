# SkillSwap

SkillSwap is a full-stack peer skill exchange platform for students. It helps learners find people who can teach skills they want to learn, schedule learning sessions, exchange real-time messages, and build a reputation through points, badges, ratings, and feedback.

The project includes a responsive browser frontend and an Express/MongoDB backend with JWT authentication and Socket.IO chat.

## Features

- Register and log in with JWT-based authentication
- Create and edit profiles with skills to teach and skills to learn
- Discover peers using bidirectional skill matching
- Schedule and track mentoring or learning sessions
- Chat with peers over REST and Socket.IO real-time events
- View unread messages and online presence
- Submit ratings and written feedback after sessions
- Earn points and completed-session statistics
- View a public leaderboard
- Use a built-in sample dataset for demonstration

## Tech Stack

- **Frontend:** HTML5, CSS3, vanilla JavaScript
- **Backend:** Node.js, Express 5
- **Database:** MongoDB with Mongoose
- **Authentication:** JSON Web Tokens and bcrypt password hashing
- **Real-time communication:** Socket.IO
- **Development:** Nodemon
- **Fallback database:** `mongodb-memory-server`

## Project Structure

```text
.
├── middleware/
│   └── auth.js              # JWT request authentication
├── models/
│   ├── Feedback.js          # Ratings and feedback schema
│   ├── Message.js           # Chat message schema
│   ├── Session.js           # Mentoring session schema
│   └── User.js              # User profile and credentials
├── public/
│   ├── js/api.js            # Frontend API and token service
│   ├── app.js               # Shared browser behavior and page logic
│   ├── *.html               # Landing, auth, dashboard, profile, and chat pages
│   └── styles.css           # Shared responsive styles
├── routes/
│   ├── auth.js              # Registration, login, and current user
│   ├── feedback.js          # Feedback submission and retrieval
│   ├── messages.js          # Conversations and chat contacts
│   ├── sessions.js          # Session scheduling and updates
│   └── users.js             # Profiles, matches, and leaderboard
├── seed.js                  # MongoDB seed script
├── server.js                # Express, Socket.IO, database startup, and seed fallback
└── package.json
```

## Prerequisites

- Node.js 18 or newer
- npm
- MongoDB running locally, or MongoDB Atlas access

The server can also start with an ephemeral in-memory MongoDB instance when the configured MongoDB server is unavailable. In-memory data is deleted when the server stops.

## Installation

1. Clone the repository and enter the project directory:

```bash
git clone <repository-url>
cd smart-peer-exchange
```

2. Install dependencies:

```bash
npm install
```

3. Create a `.env` file in the project root:

```dotenv
PORT=3000
MONGODB_URI=mongodb://localhost:27017/skillswap
JWT_SECRET=replace-with-a-long-random-secret
```

For MongoDB Atlas or another hosted database, set `MONGODB_URI` to that database connection string.

## Running the Application

Start the server:

```bash
npm start
```

For automatic server restarts during development:

```bash
npm run dev
```

Open `http://localhost:3000` in a browser.

The API health endpoint is available at `http://localhost:3000/api/health`.

## Seeded Demo Data

To clear and populate a persistent MongoDB database with sample users, sessions, chats, and feedback:

```bash
npm run seed
```

One seeded account is:

- **Email:** `arjun@nit.edu`
- **Password:** `password123`

All accounts created by `seed.js` use `password123`.

## Main Pages

| Page | Purpose |
| --- | --- |
| `/index.html` | Landing page and project overview |
| `/login.html` | Registration and login |
| `/dashboard.html` | Profile statistics, leaderboard, and upcoming sessions |
| `/matching.html` | Skill-based peer recommendations |
| `/profile.html` | View and edit the signed-in user's profile |
| `/chat.html` | Conversations, contacts, unread counts, and real-time chat |
| `/feedback.html` | Session feedback and ratings |

## API Overview

All protected endpoints require:

```text
Authorization: Bearer <jwt-token>
```

| Area | Methods and endpoints | Authentication |
| --- | --- | --- |
| Health | `GET /api/health` | Not required |
| Authentication | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | Login/register are public; `/me` is protected |
| Profiles | `GET /api/users/profile`, `PUT /api/users/profile` | Required |
| Matching | `GET /api/users/matches`, `GET /api/users/leaderboard` | Matching requires auth; leaderboard is public |
| Public users | `GET /api/users/:id` | Not required |
| Sessions | `GET /api/sessions`, `POST /api/sessions`, `PUT /api/sessions/:id` | Required |
| Messages | `GET /api/messages/contacts`, `GET /api/messages/:userId` | Required |
| Feedback | `POST /api/feedback`, `GET /api/feedback/:userId` | Submission requires auth; retrieval is public |

## Real-Time Chat

The chat client connects to the Socket.IO server at the application origin. Socket events include:

- `user:online` - marks a user as online
- `message:send` - saves and sends a chat message
- `message:receive` - delivers a message to the recipient
- `message:sent` - confirms delivery to the sender
- `typing:start` and `typing:stop` - sends typing indicators
- `user:status` - broadcasts online/offline status

## Security Notes

- Store JWT secrets and database credentials in environment variables.
- Replace demo credentials and the default development secret before deployment.
- Use HTTPS and a restrictive CORS policy in production.
- The current public feedback and public profile routes intentionally expose limited peer and feedback data.

## License

Licensed under the MIT License.
