# ✦ Starlit

> A private watch-together app for two — built with a cozy anime celestial aesthetic.

Starlit is a full-stack Next.js PWA that lets you and your partner watch movies together in sync, chat, voice/video call, and save your favourite scenes — all wrapped in a dreamy starlit night-sky design.

---

## ✦ Features

- **Synced Movie Playback** — play, pause, seek, and anti-drift sync via Socket.IO
- **Private Watch Rooms** — create a room, share a 6-character star code
- **Real-time Chat** — themed note-card bubbles with scene timestamps
- **Emoji Reactions** — floating animations over the player
- **WebRTC Calls** — voice and video call, mute/camera toggle
- **Saved Constellations** — bookmark your favourite scenes
- **Star Journal** — shared watch history with resume support
- **Movie Upload** — MP4 + SRT subtitle support via Vercel Blob
- **PWA** — installable on Android & iOS, offline-capable
- **Anime Celestial Design** — periwinkle, lavender, midnight indigo

---

## ✦ Stack

| Layer | Tech |
|---|---|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Realtime | Socket.IO (custom Node server) |
| Video calls | WebRTC via simple-peer |
| File storage | Vercel Blob |
| Auth | JWT + bcrypt (2-user private) |
| State | Zustand |
| Deploy | Vercel |

---

## ✦ Local Setup

### 1. Clone & install

```bash
git clone <your-repo>
cd starlit
npm install
```

### 2. Set up environment variables

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
JWT_SECRET=your_super_long_random_secret_here

USER1_NAME=yourname
USER1_PASSWORD=yourpassword

USER2_NAME=partnername
USER2_PASSWORD=partnerpassword

# Get from Vercel dashboard → Storage → Blob → Create Store
BLOB_READ_WRITE_TOKEN=vercel_blob_rw_...

NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Generate PWA icons

```bash
npm install canvas
node scripts/generate-icons.js
```

### 4. Run locally

```bash
# Development (uses custom server for Socket.IO)
npx ts-node --project tsconfig.json server.ts

# Or with tsx:
npx tsx server.ts
```

Visit `http://localhost:3000`

---

## ✦ Vercel Deployment

### 1. Create Vercel Blob store

1. Go to [vercel.com/dashboard](https://vercel.com/dashboard)
2. Select your project → **Storage** → **Create Database** → **Blob**
3. Copy the `BLOB_READ_WRITE_TOKEN`

### 2. Set environment variables in Vercel

In your project's **Settings → Environment Variables**, add:

```
JWT_SECRET
USER1_NAME
USER1_PASSWORD
USER2_NAME
USER2_PASSWORD
BLOB_READ_WRITE_TOKEN
NEXT_PUBLIC_APP_URL  (your Vercel URL)
```

Optional TURN server (for WebRTC through strict NATs):
```
NEXT_PUBLIC_TURN_URL
NEXT_PUBLIC_TURN_USERNAME
NEXT_PUBLIC_TURN_CREDENTIAL
```
Free TURN: [Metered.ca](https://www.metered.ca/tools/openrelay/)

### 3. Deploy

```bash
npx vercel --prod
```

Or connect your GitHub repo to Vercel for automatic deploys.

### ⚠️ Socket.IO on Vercel

Vercel's serverless functions don't support persistent WebSocket connections natively. For full Socket.IO support, use one of:

**Option A — Vercel + Railway (recommended)**
- Deploy the Next.js app to Vercel (handles HTTP + pages)
- Deploy a minimal Socket.IO server to Railway
- Set `NEXT_PUBLIC_SOCKET_URL=https://your-railway-app.railway.app`

**Option B — Railway only**
- Deploy the entire app (including `server.ts`) to Railway
- Set `PORT` env var, point your domain

**Option C — Vercel with Ably/Pusher**
- Replace Socket.IO with a managed realtime service
- Update `src/lib/socket-server.ts` and `src/hooks/useSocket.ts`

For two users on the same network or with a VPN, Option A/B are easiest.

---

## ✦ Usage

1. Open the app and log in with User1 or User2 credentials
2. **Upload** a movie (MP4) optionally with subtitles (.srt)
3. Go to **Library** → click **Watch Together** on a movie
4. Share the **star code** with your partner
5. Partner goes to **Watch Room** → enters the code
6. Enjoy 🌙

---

## ✦ Architecture

```
starlit/
├── server.ts              # Custom Node server (Socket.IO)
├── src/
│   ├── app/
│   │   ├── api/           # Route handlers (auth, movies, rooms, history)
│   │   ├── login/         # Login page
│   │   └── (app)/         # Protected app routes
│   │       ├── library/   # Movie library
│   │       ├── upload/    # Movie upload
│   │       ├── room/      # Create/join room
│   │       │   └── [id]/  # Active watch room
│   │       └── history/   # Star journal
│   ├── components/
│   │   ├── effects/       # StarField, FloatingClouds
│   │   ├── ui/            # Nav, Button
│   │   ├── player/        # VideoPlayer, BookmarkPanel, FloatingReactions
│   │   ├── chat/          # ChatPanel
│   │   └── call/          # CallOverlay (WebRTC)
│   ├── hooks/
│   │   ├── useSocket.ts   # Socket.IO client hook
│   │   └── useWebRTC.ts   # WebRTC peer hook
│   ├── lib/
│   │   ├── auth.ts        # JWT + bcrypt
│   │   ├── storage.ts     # In-memory store
│   │   ├── socket-server.ts # Socket.IO server
│   │   ├── store.ts       # Zustand global state
│   │   └── utils.ts       # Helpers
│   └── types/index.ts     # Shared TypeScript types
└── public/
    ├── manifest.json      # PWA manifest
    └── icons/             # PWA icons
```

---

## ✦ Customisation

### Changing users/passwords
Update `.env.local` (or Vercel env vars) — no database needed.

### Persisting data across serverless instances
The in-memory store in `src/lib/storage.ts` works perfectly for a single server. For Vercel's multi-instance serverless, replace it with:
- **Vercel KV** (Redis) — recommended
- **Upstash Redis**
- **PlanetScale** (MySQL)

All the function signatures stay the same, just swap the implementation.

### Subtitle format
Upload `.srt` files alongside your `.mp4`. They're stored in Vercel Blob and served via `<track>` elements with native browser rendering.

---

*Made with ✦ and a lot of late nights*
