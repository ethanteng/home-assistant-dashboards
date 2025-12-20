# Security Control Dashboard

A self-hosted Security Control Dashboard for Home Assistant with entity discovery, pinning, and responsive UI for both desktop and tablet use.

## Architecture

- **Backend**: Node.js + TypeScript + Express (proxies Home Assistant REST API)
- **Frontend**: React + Vite + TypeScript + Tailwind CSS
- **Security**: HA token stored server-side only, never exposed to browser
- **Storage**: JSON file-based pinning system (`data/pins.json`)

## Features

- **Entity Discovery**: Automatically discovers security entities from Home Assistant
- **Pinning System**: Pin important entities for quick access
- **Responsive UI**: Optimized for both desktop (>=900px) and tablet (<900px)
- **Real-time Updates**: Polls entities every 3 seconds
- **Activity Log**: Tracks state changes with last 50 events
- **Dark Mode**: Default dark theme

## Pages

- **Overview** (`/`): Summary badges, pinned entities grid, recent activity
- **Security** (`/security`): Alarm controls, doors/windows, motion sensors
- **Cameras** (`/cameras`): Camera wall for pinned cameras
- **Announcements** (`/announcements`): Send notifications via `notify.bella_vista_announce`

## Setup

### Prerequisites

- Node.js 20+
- Home Assistant with REST API access
- Long-lived access token from Home Assistant

### Local Development

1. Clone the repository
2. Copy `.env.example` to `.env` and configure:
   ```
   HA_BASE_URL=http://homeassistant.local:8123
   HA_TOKEN=your_long_lived_access_token
   DASH_USER=admin (optional)
   DASH_PASS=secure_password (optional)
   PORT=3000
   ```

3. Install dependencies:
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```

4. Start backend:
   ```bash
   cd backend && npm run dev
   ```

5. Start frontend (in another terminal):
   ```bash
   cd frontend && npm run dev
   ```

6. Access at `http://localhost:5173`

### Docker Deployment

1. Copy `.env.example` to `.env` and configure
2. Build and start:
   ```bash
   docker-compose up -d --build
   ```
3. Access at `http://localhost:3000`

## API Endpoints

### Backend Routes

- `GET /api/health` - Health check
- `GET /api/discover/entities` - Discover entities (query params: `domains`, `q`, `include_all`)
- `GET /api/discover/services` - Discover services (query param: `domain`)
- `POST /api/service` - Call Home Assistant service (validated against allowlist)
- `GET /api/pins` - Get pins configuration
- `POST /api/pins/pin` - Pin an entity
- `POST /api/pins/unpin` - Unpin an entity
- `POST /api/pins/hide` - Hide an entity
- `POST /api/pins/unhide` - Unhide an entity
- `GET /api/camera/snapshot/:entityId` - Get camera snapshot

### Service Allowlist

- `alarm_control_panel`: `alarm_arm_home`, `alarm_arm_away`, `alarm_disarm`
- `notify`: `bella_vista_announce`
- `camera`: (none initially)

## Entity Filtering

By default, the dashboard filters entities to show only:
- `alarm_control_panel` entities
- `binary_sensor` entities matching keywords: motion, pir, door, contact, entry, window, open
- `camera` entities

Use `include_all=true` query parameter to see all entities.

## Security

- HA token is stored in backend environment variables only
- Optional Basic Auth via `DASH_USER` and `DASH_PASS` env vars
- Service calls validated against allowlist
- Frontend never directly calls Home Assistant

## Development

### Backend
```bash
cd backend
npm run dev    # Development with hot reload
npm run build  # Build for production
npm start      # Run production build
```

### Frontend
```bash
cd frontend
npm run dev     # Development server
npm run build   # Build for production
npm run preview # Preview production build
```

# How you operate it going forward

### Start / stop the whole stack

```bash
sudo systemctl start home-assistant-dashboards
sudo systemctl stop home-assistant-dashboards
```

### Restart after config changes

```bash
sudo systemctl restart home-assistant-dashboards
```

### Update code + redeploy

```bash
cd ~/home-assistant-dashboards
git pull
docker compose build
sudo systemctl restart home-assistant-dashboards
```

### Logs (actual useful ones)

```bash
journalctl -u home-assistant-dashboards -f
docker logs -f bella-vista-dashboard-backend
```