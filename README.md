<div align="center">

# ⚡ Social. // Developer Community & Networking Platform

**Task 2 — CodeAlpha Full Stack Web Development Internship**

[![Node.js](https://img.shields.io/badge/Node.js-20+-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-4.21-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![SQLite](https://img.shields.io/badge/SQLite-Embedded-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](https://sqlite.org/)
[![Design System](https://img.shields.io/badge/Design-Linear%20%2F%20Stripe%20Light-4F46E5?style=for-the-badge)](https://linear.app)
[![Playwright](https://img.shields.io/badge/Demo-Playwright%20Automated-2EAD33?style=for-the-badge&logo=playwright&logoColor=white)](https://playwright.dev/)
[![License: ISC](https://img.shields.io/badge/License-ISC-blue.svg?style=for-the-badge)](https://opensource.org/licenses/ISC)

<p align="center">
  A high-performance, developer-first micro-social networking platform crafted with a crisp, modern <b>Light Theme</b> design system inspired by <b>Linear</b>, <b>Raycast</b>, and <b>Stripe</b>. Features interactive developer polls, Raycast command palette (`Ctrl+K`), rich markdown code syntax highlighting, multi-emoji tech reactions, GitHub-style 30-day activity heatmaps, saved bookmarks, and a zero-broken-image avatar engine.
</p>

[Video Demo](#-video-demonstration) • [Quick Start](#-quick-start) • [Key Features](#-key-features) • [Light Design System](#-real-tech-light-design-system) • [API Reference](#-api-endpoints) • [Database Architecture](#-database-schema) • [Demo Accounts](#-seed--demo-accounts)

---

</div>

## 🎥 Video Demonstration

The project includes an automated, high-definition 60-second video walkthrough generated with Playwright and Chrome:

> **Walkthrough highlights:** User authentication → Clean light feed navigation → Raycast `Ctrl+K` palette search → Interactive developer poll deployment → Multi-emoji technical reactions & live voting → Profile timeline with GitHub-style 30-day activity heatmap grid.

> **MP4 Video Demo**
> <video controls src="demo-output/Social-App-Showcase.mp4" title="Title"></video>

---

## 🌌 Overview

**Social.** is a lightweight, responsive social platform designed specifically for engineers, creators, and product builders. Engineered with clean separation of concerns, native CommonJS modular architecture, and embedded SQLite persistence, it offers a seamless local-first developer experience without heavy external cloud services.

### ✨ Highlights & Core Features

- **Crisp High-Tech Light Canvas:** Pure `#f8fafc` slate canvas with frosted glass top navigation (`backdrop-filter: blur(16px)`), pure `#ffffff` cards with subtle elevation shadows, crisp hairline borders (`#e2e8f0`), deep `#0f172a` typography, and vibrant `#4f46e5` tech indigo accents.
- **Raycast Command Palette (`⌘K` / `Ctrl+K`):** Global floating modal for instantaneous keyboard navigation, developer search, profile routing, and quick actions (`public/js/palette.js`).
- **Rich Markdown & Syntax Highlighting:** Multi-language code syntax highlighting (JS, TS, Python, Rust, Go, SQL, HTML) with formatted blockquotes and a 1-click **"Copy Code"** button (`public/js/markdown.js`).
- **Interactive Developer Polls:** Real-time single-choice polling with animated percentage progress bars and vote telemetry.
- **Multi-Emoji Tech Reactions:** Developer reaction bar with counter chips for ⭐ _Star_, 🚀 _Rocket_, 🔥 _Fire_, 💡 _Insight_, and 🐛 _Bug_ (`routes/likes.js`).
- **Saved Bookmarks Feed:** 1-click transmission saving and dedicated **"🔖 Saved Bookmarks"** view tab.
- **Builder Profiles & Activity Telemetry:** Custom tech stack badges (e.g. `TypeScript`, `Node.js`, `Rust`), custom status badges (e.g. `🟢 Shipping v2.4`), and a GitHub-style **30-day activity heatmap grid** (`public/js/profile.js`).
- **Resilient Avatar Engine:** High-definition curated Unsplash developer portraits paired with an automatic procedural SVG initials fallback engine (`public/js/avatar.js`) to guarantee **zero broken images**.
- **Defensive Security:** JWT stateless authentication, bcrypt password hashing, `helmet` Content Security Policy, and tiered `express-rate-limit` guards.

---

## 🛠️ Tech Stack & Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    CLIENT BROWSER                           │
│     Vanilla ES Modules • Modern CSS Variables • Linear UI   │
│      index.html   profile.html   login.html   register.html │
│     palette.js    markdown.js    avatar.js    feed.js       │
└──────────────────────────┬──────────────────────────────────┘
                           │ HTTP / REST / JSON
┌──────────────────────────▼──────────────────────────────────┐
│                   EXPRESS.JS SERVER                         │
│   Helmet CSP • CORS • Rate Limiting • Multer Image Uploads  │
│   ├─ /api/auth          (Register, Login, Me)               │
│   ├─ /api/users         (Profile, Follows, Heatmap, Search) │
│   ├─ /api/posts         (Feed, Create, Polls, Bookmarks)    │
│   ├─ /api/posts/:id/comments (Threaded Discussions)         │
│   ├─ /api/posts/:id/like     (Multi-Emoji Reactions)        │
│   └─ /api/notifications      (Read / Unread Alerts)         │
└──────────────────────────┬──────────────────────────────────┘
                           │ SQL Queries (better-sqlite3 / node:sqlite)
┌──────────────────────────▼──────────────────────────────────┐
│                 SQLITE DATABASE (social.db)                 │
│   Users • Posts • Comments • Followers • Post_Likes • Polls │
└─────────────────────────────────────────────────────────────┘
```

| Component            | Technology                               | Description                                                     |
| :------------------- | :--------------------------------------- | :-------------------------------------------------------------- |
| **Backend Runtime**  | Node.js (v18+)                           | Fast asynchronous JavaScript runtime                            |
| **Server Framework** | Express.js 4.x                           | RESTful API routes & static client delivery                     |
| **Database**         | SQLite (`social.db`)                     | Fast, file-based embedded SQL engine                            |
| **Authentication**   | JWT (`jsonwebtoken`) + `bcryptjs`        | Secure Bearer token authentication & salted password hashing    |
| **Security Layer**   | `helmet` + `express-rate-limit` + `cors` | Strict CSP headers, brute-force protection, origin controls     |
| **Asset Pipeline**   | `multer`                                 | Disk-buffered uploads for post media & user avatars             |
| **Frontend UI**      | Vanilla HTML5 / CSS3 / ES Modules        | Zero-build-step, zero-framework runtime performance             |
| **Design System**    | Linear / Stripe Light Mode               | Frosted glass headers, subtle elevation, responsive grid        |
| **Demo Recorder**    | Playwright + FFmpeg                      | Automated headless browser recording script (`record-demo.cjs`) |
| **Typography**       | `Inter` + `JetBrains Mono`               | Crisp display hierarchy and monospace technical metadata        |

---

## 🎨 Real Tech Light Design System

Curated from **Linear Light Mode**, **Stripe Docs**, and **Apple Developer** UI standards:

- **Palette Hierarchy:**
  - `Canvas`: `#f8fafc` (Ultra-clean slate canvas with subtle radial illumination)
  - `Cards & Surfaces`: `#ffffff` (Elevated cards with soft border and subtle drop shadows)
  - `Hairlines`: `#e2e8f0` crisp borders with `#cbd5e1` active borders
  - `Signature Accent`: `#4f46e5` (Tech indigo) with glowing focus rings
  - `Semantic Accents`: `#059669` (Emerald/Online), `#0891b2` (Cyan/Telemetry), `#e11d48` (Danger/Log out)
- **Component Polish:**
  - **Frosted Top Nav:** 16px backdrop blur, clean pill actions, live notifications badge, user capsule.
  - **Raycast Command Palette (`Ctrl+K`):** Centered floating spotlight bar with keyboard hints (`ESC`, `↵`).
  - **Deterministic SVG Avatars:** If an external image fails or is unavailable, the client dynamically renders an SVG avatar using the user's initials and a deterministic gradient based on their name.

---

## 🚀 Quick Start

### 1. Prerequisites

- **Node.js** v18.0.0 or higher
- **npm** or **pnpm**

### 2. Clone & Install

```bash
# Cone from Github
git clone https://github.com/Bructi/CodeAlpha_SocialMediaPlatform.git

# Navigate to the project directory
cd CodeAlpha_SocialMediaPlatform

# Install project dependencies
npm install
```

### 3. Environment Configuration

A default `.env` is included in the project root:

```env
PORT=3000
JWT_SECRET=replace-this-with-a-strong-random-secret-in-production
JWT_EXPIRES_IN=7d
FRONTEND_ORIGIN=http://localhost:3000
```

### 4. Seed the Database

Populate the database with pre-configured developer profiles, posts, comments, polls, and follow relationships:

```bash
npm run seed
```

### 5. Launch Application

```bash
# Development mode (with live Nodemon hot-reload)
npm run dev

# Or standard production start
npm start
```

Open your browser and navigate to:  
👉 **`http://localhost:3000`**

### 6. Record Demo Video (Optional)

```bash
# Rehearse the automated flow
node record-demo.cjs --rehearse

# Record the full 60-second video demo
node record-demo.cjs
```

---

## 👥 Seed & Demo Accounts

All seed accounts share the same default password: **`password123`**

| Name            | Role                                  | Email                | Password      |
| :-------------- | :------------------------------------ | :------------------- | :------------ |
| **Alex Rivera** | Design Lead & Systems Architect       | `alex@example.com`   | `password123` |
| **Sam Chen**    | Distributed Systems Engineer          | `sam@example.com`    | `password123` |
| **Jordan Lee**  | Creative Technologist & Shader Artist | `jordan@example.com` | `password123` |
| **Taylor Kim**  | Product Engineer & Tooling Advocate   | `taylor@example.com` | `password123` |

_(You can also click **"Join"** on the top navigation bar to create a new profile with an auto-assigned developer avatar)._

---

## 📡 API Endpoints

### 🔐 Authentication (`/api/auth`)

| Method | Endpoint             | Description                               | Auth Required |
| :----- | :------------------- | :---------------------------------------- | :-----------: |
| `POST` | `/api/auth/register` | Register new user (name, email, password) |      No       |
| `POST` | `/api/auth/login`    | Authenticate with email & password        |      No       |
| `GET`  | `/api/auth/me`       | Fetch authenticated user context          |      Yes      |

### 👤 Users & Social Graph (`/api/users`)

| Method   | Endpoint                       | Description                        | Auth Required |
| :------- | :----------------------------- | :--------------------------------- | :-----------: |
| `GET`    | `/api/users/:id`               | Get public profile details         |      No       |
| `GET`    | `/api/users/me/profile`        | Get logged-in user profile details |      Yes      |
| `PATCH`  | `/api/users/me/bio`            | Update user bio                    |      Yes      |
| `POST`   | `/api/users/me/avatar`         | Upload profile avatar (max 2MB)    |      Yes      |
| `GET`    | `/api/users/search?q={query}`  | Search users by name or email      |      Yes      |
| `POST`   | `/api/users/:id/follow`        | Follow a user                      |      Yes      |
| `DELETE` | `/api/users/:id/follow`        | Unfollow a user                    |      Yes      |
| `GET`    | `/api/users/:id/followers`     | List followers of user             |      No       |
| `GET`    | `/api/users/:id/following`     | List users followed by user        |      No       |
| `GET`    | `/api/users/:id/follow-status` | Check follow relationship status   |      Yes      |

### 📝 Posts, Polls & Feeds (`/api/posts`)

| Method   | Endpoint                  | Description                                      | Auth Required |
| :------- | :------------------------ | :----------------------------------------------- | :-----------: |
| `GET`    | `/api/posts/feed`         | Feed of followed users' posts + own posts        |      Yes      |
| `POST`   | `/api/posts`              | Create new post (supports optional image & poll) |      Yes      |
| `GET`    | `/api/posts/:id`          | Fetch specific post by ID                        |      No       |
| `GET`    | `/api/posts/user/:userId` | Get all posts created by a specific user         |      No       |
| `DELETE` | `/api/posts/:id`          | Delete own post                                  |      Yes      |
| `POST`   | `/api/posts/:id/vote`     | Cast vote on an interactive post poll            |      Yes      |
| `POST`   | `/api/posts/:id/bookmark` | Bookmark / Save a transmission                   |      Yes      |

### 💬 Comments & Reactions

| Method   | Endpoint                         | Description                                                  | Auth Required |
| :------- | :------------------------------- | :----------------------------------------------------------- | :-----------: |
| `GET`    | `/api/posts/:postId/comments`    | List all comments on a post                                  |      No       |
| `POST`   | `/api/posts/:postId/comments`    | Add comment to a post                                        |      Yes      |
| `DELETE` | `/api/comments/:id`              | Remove own comment                                           |      Yes      |
| `POST`   | `/api/posts/:postId/like`        | Toggle reaction (`star`, `rocket`, `fire`, `insight`, `bug`) |      Yes      |
| `GET`    | `/api/posts/:postId/like/status` | Query reaction summary & counts                              |      Yes      |

### 🔔 Notifications & Health

| Method  | Endpoint                          | Description                       | Auth Required |
| :------ | :-------------------------------- | :-------------------------------- | :-----------: |
| `GET`   | `/api/notifications`              | Fetch user notification feed      |      Yes      |
| `GET`   | `/api/notifications/unread-count` | Get count of unread notifications |      Yes      |
| `PATCH` | `/api/notifications/:id/read`     | Mark notification as read         |      Yes      |
| `GET`   | `/api/health`                     | Service health status check       |      No       |

---

## 🗄️ Database Schema

The SQLite database (`config/social.db`) utilizes relational foreign keys and cascading delete rules:

```sql
-- Users
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  bio TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  tech_stack TEXT DEFAULT '',
  status TEXT DEFAULT '',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Posts
CREATE TABLE posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  image_url TEXT DEFAULT '',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Comments
CREATE TABLE comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Followers Graph
CREATE TABLE followers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  follower_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  following_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(follower_id, following_id)
);

-- Multi-Emoji Reactions
CREATE TABLE post_likes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  reaction_type TEXT DEFAULT 'star',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, post_id)
);

-- Interactive Polls
CREATE TABLE polls (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  options TEXT NOT NULL, -- JSON array of options
  votes TEXT DEFAULT '{}', -- JSON map of userId -> optionIndex
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Notifications
CREATE TABLE notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  actor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL, -- 'like', 'comment', 'follow', 'poll_vote'
  post_id INTEGER REFERENCES posts(id) ON DELETE CASCADE,
  is_read INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

---

## 📂 Project Directory Structure

```
CodeAlpha_SocialMediaPlatform/
├── .antigravity/
│   └── memory/             # Persistent architectural context & decisions
├── config/
│   ├── db.js               # SQLite database connection & schema bootstrap
│   └── social.db           # SQLite database file (auto-generated)
├── demo-output/            # Recorded application demonstration videos
│   ├── Social-App-Showcase.mp4   # LinkedIn-ready H.264 video
│   └── Social-App-Showcase.webm  # High-definition WebM source
├── middleware/
│   └── auth.js             # JWT verification & token generator
├── public/                 # Static frontend client assets
│   ├── css/
│   │   └── style.css       # Complete Light Tech Design System
│   ├── js/
│   │   ├── api.js          # Centralized fetch client with bearer auth
│   │   ├── auth.js         # Authentication forms, navigation & search
│   │   ├── avatar.js       # Unsplash resolver & procedural SVG fallback
│   │   ├── feed.js         # Post composer, feed stream, likes, comments, polls
│   │   ├── markdown.js     # Code syntax highlighting & 1-click clipboard copy
│   │   ├── palette.js      # Raycast-style Ctrl+K command palette
│   │   └── profile.js      # User profiles, bio editor, heatmap & tech stack
│   ├── uploads/            # Multer disk storage for avatars & post media
│   ├── index.html          # Feed & Transmission Composer view
│   ├── login.html          # Developer Access Gateway
│   ├── profile.html        # Developer Profile & Timeline
│   └── register.html       # Account Initialization view
├── routes/
│   ├── auth.js             # Authentication endpoints
│   ├── comments.js         # Comment interactions
│   ├── likes.js            # Multi-emoji reaction endpoints
│   ├── notifications.js    # Activity notification stream
│   ├── posts.js            # Post creation, retrieval, polls & bookmarks
│   └── users.js            # Profiles, follows, search & activity telemetry
├── .env                    # Environment configuration
├── .gitignore              # Git ignore rules
├── code.bat                # Utility launcher
├── package.json            # Node.js project manifest & scripts
├── record-demo.cjs         # Automated Playwright video recording script
├── seed.js                 # Database seeder with demo personas
├── server.js               # Express application entrypoint
└── README.md               # Project documentation
```

---

## 🛡️ Security & Defensive Engineering

- **Content Security Policy (CSP):** Helmet configured to allow trusted resources (`https://images.unsplash.com`, Google Fonts) while guarding against cross-site scripting (XSS).
- **Graceful Port Handling:** Defensive `server.on('error')` handler for `EADDRINUSE` to detect and guide port resolution cleanly.
- **Fail-Safe Procedural Avatars:** Deterministic inline SVG generation guarantees avatars always render smoothly with no broken image icons.
- **Payload & Input Guards:** 5MB limit on post images and 2MB limit on profile avatars with mime-type filters and sanitized HTML rendering.

---

<div align="center">
  <b>Developed for CodeAlpha Internship — Full Stack Web Development Task 2</b><br>
  Built with precision, performance, and modern developer aesthetics.
</div>
