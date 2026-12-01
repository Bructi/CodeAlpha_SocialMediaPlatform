<div align="center">

<img src="public/assets/sunset-window.jpg" alt="Baithak Golden-Hour Window" width="100%" style="max-height: 280px; object-fit: cover; border-radius: 16px;" />

# ☕ Baithak (बैठक) — Chai, Charcha & Code

**Task 2 — CodeAlpha Full Stack Web Development Internship**

[![Node.js](https://img.shields.io/badge/Node.js-20+-15803d?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-4.21-131b2e?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![SQLite](https://img.shields.io/badge/SQLite-Embedded-e05a1b?style=for-the-badge&logo=sqlite&logoColor=white)](https://sqlite.org/)
[![Design System](https://img.shields.io/badge/Design-Golden%20Hour%20Editorial-f59e0b?style=for-the-badge)](public/css/tokens.css)
[![Made in India](https://img.shields.io/badge/Made%20with%20%E2%98%95-India-e05a1b?style=for-the-badge)](https://github.com)

<p align="center">
  <b>Baithak (बैठक)</b> is India’s warm, golden-hour social community for developers, designers, and storytellers. Built with a custom <b>Sunset &amp; Twilight Editorial Design System</b>, batched N+1-free SQLite APIs, 1-click demo login, chai-time polls, Indian multi-emoji reactions, and a 30-day activity heatmap.
</p>

[Highlights](#-highlights--core-features) • [Golden-Hour Design System](#-golden-hour-design-system) • [Architecture](#%EF%B8%8F-tech-stack--architecture) • [Quick Start](#-quick-start) • [Demo Accounts](#-indian-demo-accounts) • [API Reference](#-api-endpoints)

</div>

---

## ✨ Highlights & Core Features

- **Golden-Hour & Twilight UI:** Inspired by an evening chai by the window — sunlit parchment canvas (`#fdf7ee`), kesar-saffron actions (`#e05a1b`), deep twilight indigo accents (`#131b2e`), and warm `Fraunces` + `Plus Jakarta Sans` typography.
- **3-Column Responsive App Shell:**
  - **Left Rail:** Quick navigation (`Sabka Feed`, `Following`, `Saved Posts`, `My Profile`) and clickable **Chai-Time Topics** (`Chai`, `Bengaluru`, `Design`, `SQLite`, `Jaipur`).
  - **Center Feed:** Golden-hour welcome banner, **Start a Charcha** composer with image upload & live polls, and rich markdown code blocks.
  - **Right Rail:** **Creators to Follow** with 1-click follow and a `Ctrl + K` Spotlight shortcut card.
- **Indian Multi-Emoji Reactions:** Express yourself with **❤️ Dil**, **🔥 Kadak**, **☕ Chai**, **💡 Jugaad**, and **🚀 Shabash** (`routes/likes.js`).
- **Effortless 1-Click Demo Login:** Jump straight into the community as **Aarav Sharma** or **Priya Nair** from `login.html` or the guest welcome card — no typing required.
- **N+1-Free Batched Backend:** `enrichPosts()` in `routes/posts.js` batches reactions, bookmarks, poll votes, and comments using `IN (...)` queries instead of per-post loops.
- **Creator Profiles & Activity Heatmap:** Custom status badges, skill/tech tags, avatar upload, and a 30-day contribution heatmap (`public/js/profile.js`).
- **Command Palette (`Ctrl + K` / `⌘K`):** Instant keyboard navigation and live creator search (`public/js/palette.js`).

---

## 🎨 Golden-Hour Design System

All colors, typography, radii, and elevation live in [`public/css/tokens.css`](public/css/tokens.css), derived directly from the sunset-window artwork:

| Token | Hex | Role |
| :--- | :--- | :--- |
| `--canvas` | `#fdf7ee` | Warm sunlit notebook paper background |
| `--surface-1` | `#fffcf7` | Elevated linen post & rail cards |
| `--surface-twilight` | `#131b2e` | Deep evening sky for hero banner & code blocks |
| `--ink` | `#261912` | Roasted espresso / dark teak headings |
| `--primary` | `#e05a1b` | Kesar saffron primary buttons & active states |
| `--gold-bright` | `#f59e0b` | Golden sunset horizon highlights |

---

## 🛠️ Tech Stack & Architecture

```
┌───────────────────────────────────────────────────────────────────┐
│                         CLIENT BROWSER                            │
│    Vanilla ES Modules • tokens.css • Fraunces + Plus Jakarta Sans │
│      index.html     profile.html     login.html     register.html │
└───────────────────────────────┬───────────────────────────────────┘
                                │ REST / JSON / Bearer JWT
┌───────────────────────────────▼───────────────────────────────────┐
│                        EXPRESS.JS SERVER                          │
│     Helmet CSP • CORS • Rate Limiting • Multer Image Uploads      │
│     ├─ /api/auth             Register, Login, Me                  │
│     ├─ /api/users            Profiles, Suggestions, Follow, Map   │
│     ├─ /api/posts            Explore, Feed, Polls, Bookmarks      │
│     ├─ /api/posts/:id/comments  Threaded Discussions              │
│     ├─ /api/posts/:id/like   Dil / Kadak / Chai / Jugaad / Shabash│
│     └─ /api/notifications    Real-time Read / Unread Alerts       │
└───────────────────────────────┬───────────────────────────────────┘
                                │ Batched SQL (node:sqlite)
┌───────────────────────────────▼───────────────────────────────────┐
│                     SQLITE DATABASE (social.db)                   │
│    Users • Posts • Comments • Followers • Post_Likes • Polls      │
└───────────────────────────────────────────────────────────────────┘
```

---

## 🚀 Quick Start

### 1. Prerequisites
- **Node.js** v20+ (uses built-in `node:sqlite`)
- **npm**

### 2. Install & Seed
```bash
npm install
npm run seed:reset
```

### 3. Start the Server
```bash
npm start
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

## 👥 Indian Demo Accounts

All seeded accounts share the password **`password123`** (or use the **1-Click Demo Login** buttons on `login.html`):

| Creator | Email | City & Focus |
| :--- | :--- | :--- |
| **Aarav Sharma** | `aarav@baithak.in` | Bengaluru • Full-Stack & Masala Chai |
| **Priya Nair** | `priya@baithak.in` | Kochi • Product Design & Golden-Hour UI |
| **Rohan Deshmukh** | `rohan@baithak.in` | Pune • Rust, Go & Filter Kaapi |
| **Ananya Verma** | `ananya@baithak.in` | Jaipur • Creative Coding & Journaling |
| **Kabir Malhotra** | `kabir@baithak.in` | Gurugram • Indie Products & Community |

---

## 📡 API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register a new creator account |
| `POST` | `/api/auth/login` | Authenticate and receive JWT |
| `GET` | `/api/posts/explore` | Sabka Feed — all community posts (batched) |
| `GET` | `/api/posts/feed` | Posts from followed creators + self (batched) |
| `POST` | `/api/posts` | Create post with optional image & poll |
| `POST` | `/api/posts/:id/like` | Toggle Indian reaction (`star`, `fire`, `rocket`, `insight`, `bug`) |
| `POST` | `/api/posts/:id/poll/vote` | Cast or change poll vote |
| `POST` | `/api/posts/:id/bookmark` | Save / unsave post |
| `GET` | `/api/users/suggestions` | Discover creators to follow |
| `GET` | `/api/users/:id/activity` | 30-day contribution heatmap data |
| `GET` | `/api/health` | Server health check |

---

<div align="center">
  <sub>Built for CodeAlpha Full Stack Web Development Internship • Designed with warmth in India ☕</sub>
</div>
