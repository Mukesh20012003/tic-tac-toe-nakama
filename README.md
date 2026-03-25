# 🎮 Multiplayer Tic-Tac-Toe with Nakama Backend

A production-ready, real-time multiplayer Tic-Tac-Toe game with server-authoritative architecture using **Nakama** as the backend infrastructure and **React** for the frontend.

## 🏗️ Architecture

┌─────────────────┐ WebSocket ┌──────────────────┐
│ React Client │ ◄──────────────────────► │ Nakama Server │
│ (Vite + TS) │ Real-time Match Data │ (Game Logic) │
└─────────────────┘ └──────────────────┘
│
▼
┌──────────────────┐
│ PostgreSQL DB │
│ (Player Data) │
└──────────────────┘


### Design Decisions

- **Server-Authoritative**: All game logic runs on the server. Clients only send move requests; the server validates and broadcasts state updates. This prevents cheating.
- **Nakama Match Handler**: Uses Nakama's authoritative multiplayer match system with `matchInit`, `matchJoin`, `matchLoop` lifecycle hooks.
- **Real-time Communication**: WebSocket connections for instant game state updates between players.
- **Stateless Frontend**: React frontend doesn't maintain game logic — it only renders what the server tells it.

## ✨ Features

### Core Features
- ✅ **Server-Authoritative Game Logic** — All moves validated server-side
- ✅ **Anti-Cheat** — Turn order, position validity, board state all checked on server
- ✅ **Matchmaking System** — Automatic player pairing with room discovery
- ✅ **Real-time Updates** — Instant game state sync via WebSocket
- ✅ **Player Connection Handling** — Graceful disconnect/reconnect handling

### Bonus Features
- ✅ **Concurrent Game Support** — Multiple simultaneous isolated game sessions
- ✅ **Leaderboard System** — Global rankings with win/loss/draw tracking
- ✅ **Timer-Based Game Mode** — 30-second turn limit with auto-forfeit
- ✅ **Mobile-Responsive UI** — Optimized for mobile devices

## 🛠️ Tech Stack

| Component | Technology |
|-----------|-----------|
| Frontend | React + TypeScript + Vite |
| Backend | Nakama (Heroic Labs) |
| Database | PostgreSQL 15 |
| Real-time | WebSocket via Nakama JS SDK |
| Deployment | Docker + Docker Compose |
| Frontend Hosting | Vercel |
| Backend Hosting | DigitalOcean / AWS |

## 📦 Setup & Installation

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- [Node.js 18+](https://nodejs.org/)
- [Git](https://git-scm.com/)

### Local Development

1. **Clone the repository**
```bash
git clone https://github.com/YOUR_USERNAME/tic-tac-toe-nakama.git
cd tic-tac-toe-nakama