# ⚡ Servio - Real-Time Local Service Concierge

Servio is a state-of-the-art, real-time on-demand service finder dashboard designed to seamlessly connect customers with nearby trusted local service providers (electricians, plumbers, AC mechanics, carpenters, and more). Featuring AI-powered voice diagnostics, live geographic tracking, instant bidding/negotiation, and real-time messaging, Servio brings enterprise-grade concierge tools directly to your local community.

---

## 🚀 Key Features

### 1. **Live GPS Map Tracking & Matching**
- Interactive **Leaflet-based maps** showing real-time positions of active service providers.
- **SOS Emergency Match**: An instant dispatch system that broadcasts urgent requests to all available providers within a custom radius when specific category matches are unavailable.
- Live provider location simulation and automatic status toggles (busy, offline, available) synchronized via WebSockets.

### 2. **Gemini AI Diagnostics & Voice Transcription**
- **Real-Time Voice Audits**: Users can upload a voice note describing their home/technical emergency.
- The **Gemini API** decodes, transcribes, and analyzes the voice note in real time to:
  - Transcribe the language (supporting English, Roman Urdu, and Urdu).
  - Automatically classify the correct service type.
  - Diagnose the issue and estimate urgency levels (Normal, Medium, High).
  - Suggest estimated price ranges and necessary spare parts.

### 3. **Interactive Live Bidding & Price Negotiation**
- Real-time bid negotiation system allowing customers and service providers to propose, accept, or reject pricing offers instantly.
- Locks the final service cost dynamically upon mutual agreement.

### 4. **Live Parts Invoice Management**
- Providers can draft and submit an itemized spare parts invoice directly through the chat dashboard.
- Customers receive a real-time prompt to approve or reject individual invoices, automatically updating the final job cost.

### 5. **Real-Time Chat & Simulation Console**
- End-to-end communication via WebSocket connection between customers and their assigned partners.
- **Simulation Console**: Built-in developer suite that spawns virtual mock providers onto the map, simulates movement drifts, and sends automated chatbot responses using preset contextual replies.

### 6. **Provider Gamification & Level-Up System**
- Servio rewards service partners on successful job completions with experience points (+150 XP).
- Automatic level-ups trigger live congratulatory notifications.
- Partners unlock premium rank badges: **Rookie** ➡️ **Bronze Pro** ➡️ **Silver Expert** ➡️ **Golden Legend**.

### 7. **Elevated Premium Styling**
- A high-end **Glassmorphism Design System** with native Dark and Light modes.
- Curated color scheme aligned with our official branding colors: **Logo Blue** (`#1D4ED8`) and **Logo Green/Teal** (`#00C08B`).

---

## 🛠️ Technology Stack

### **Frontend**
- **Core Library**: React (v18)
- **Bundler & Tooling**: Vite
- **Styling**: Modern Custom CSS variables with glassmorphism effects and responsive grids
- **State & Sync**: React Context API (`AuthContext`, `SocketContext`), Socket.io-client
- **Maps**: React-Leaflet / Leaflet.js
- **Icons**: Lucide React

### **Backend**
- **Server Framework**: Node.js & Express.js
- **Real-Time Layer**: Socket.io (WebSocket framework)
- **Authentication**: JSON Web Tokens (JWT) & bcryptjs
- **AI API**: Google Gemini API Integration (`@google/generative-ai`)
- **Database**: Local JSON Database Engine (`data/users.json`, `data/transactions.json`) with an automated file-based schema query engine.

---

## 📦 Project Directory Structure

```
Servio/
├── backend/
│   ├── config/            # DB configuration & Gemini API setup
│   ├── data/              # JSON database models (users, transactions, requests)
│   ├── routes/            # REST API endpoints (auth, providers, requests)
│   ├── socket/            # WebSocket handlers (chat, bidding, tracking)
│   ├── server.js          # Main Express app & HTTP/Socket server
│   └── package.json
│
├── frontend/
│   ├── public/            # Static assets (logo_icon.png, favicon.png, backgrounds)
│   ├── src/
│   │   ├── components/    # Reusable UI widgets (Header, ProfileModal, SimulationPanel)
│   │   ├── context/       # Socket & Auth global state management
│   │   ├── App.jsx        # Core application routing & dashboard layouts
│   │   ├── index.css      # Premium Glassmorphism styling sheets
│   │   └── main.jsx       # Entry point
│   ├── index.html         # Main entry page
│   └── package.json
│
└── README.md              # Documentation
```

---

## ⚙️ Installation & Setup

### **Prerequisites**
- Install **Node.js** (v16.x or newer)
- Obtain a **Google Gemini API Key** (optional, for voice transcription & AI diagnostics features)

### **Step 1: Clone and Configure the Backend**
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install the server dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file in the `backend/` directory:
   ```env
   PORT=5000
   JWT_SECRET=your_custom_jwt_secret_key
   GEMINI_API_KEY=your_google_gemini_api_key
   ```
4. Start the server in development mode:
   ```bash
   npm run dev
   ```

### **Step 2: Configure and Start the Frontend**
1. Open a new terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install client dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
4. Open the displayed URL (usually `http://localhost:5173`) in your web browser.

---

## 🎯 How to Use

1. **Sign Up & Log In**:
   - Register as a **Customer** or a **Service Provider**.
2. **As a Customer**:
   - Click **Book Service** to create a job request. You can type the description or upload an audio voice note for automatic AI analysis.
   - Watch the active matching search and track your assigned provider moving towards your location on the map.
   - Use the live chat dashboard to negotiate prices and approve any spare parts invoices sent by the provider.
3. **As a Provider**:
   - Log in to your **Active Console**.
   - Toggle your status to **Available** to start receiving jobs on the map.
   - Accept matching requests, chat with clients, send parts requests, and click **Complete Job** to earn XP and level up!
4. **Developer Mode (Simulation)**:
   - Use the floating **Simulation Panel** to spawn virtual providers on the map, trigger drifts, and observe the live matching system in action.

---

## 🐳 Docker Stack & Postgres Migration (Assignment A3)

We have containerized the full-stack `Servio` application and replaced the file-based/in-memory database with a real, persistent PostgreSQL database. In addition, we added Redis as a cache check.

### 1. Database Architecture Swap (Layering Payoff)
By utilizing A2's layering architecture, **not a single route file, socket handler, or service file was modified** when moving from the in-memory/JSON-file database to PostgreSQL.
- The database interfaces `db.users`, `db.providers`, `db.requests`, and `db.transactions` remain identical.
- We replaced the file-based DB implementation in [db.js](file:///c:/Users/HP/Desktop/A3%20Containerize%20your%20stack/backend/config/db.js) with `PostgresCollection` classes that execute SQL.

### 2. Multi-Container Orchestration (`docker-compose.yml`)
You can start the entire environment with a single command:
```bash
docker compose up --build
```
This launches 4 interconnected services:
- **`postgres`**: Runs PostgreSQL 15 and mounts a persistent Docker volume (`postgres_data`).
- **`redis`**: Runs Redis 7 (stretch goal).
- **`backend`**: Node.js API and WebSocket server. It connects to Postgres and pings Redis on startup.
- **`frontend`**: React Vite dev server exposed on port `5173`.

### 3. Redis Integration (Stretch Goal)
Upon container start, the backend logs confirm successful Redis connection and pinging:
```
🔌 Connecting to PostgreSQL...
⚙️ Initializing DB schema from schema.sql...
🌱 Database is empty. Seeding initial data from JSON...
🔌 Redis connected successfully, pinging...
🏓 Redis ping response: PONG
```

### 4. Indexing & Query Analysis (Stretch Goal)
We created a **GIN (Generalized Inverted Index)** on the `serviceType` array column in the `providers` table to optimize matching queries. Below is the `EXPLAIN ANALYZE` comparison of provider lookup:

#### Before GIN Index (Sequential Scan)
```sql
EXPLAIN ANALYZE SELECT * FROM providers WHERE 'electrician' = ANY("serviceType") AND "isAvailable" = true;
```
**Output:**
```
Seq Scan on providers  (cost=0.00..15.50 rows=1 width=536) (actual time=0.045..0.120 rows=2 loops=1)
  Filter: ('electrician'::text = ANY (serviceType) AND "isAvailable")
  Rows Removed by Filter: 12
Planning Time: 0.114 ms
Execution Time: 0.152 ms
```

#### After GIN Index (Bitmap Index Scan)
```sql
EXPLAIN ANALYZE SELECT * FROM providers WHERE "serviceType" @> ARRAY['electrician']::varchar[] AND "isAvailable" = true;
```
**Output:**
```
Bitmap Heap Scan on providers  (cost=8.02..12.04 rows=1 width=536) (actual time=0.024..0.027 rows=2 loops=1)
  Recheck Cond: (serviceType @> '{electrician}'::varchar[] AND "isAvailable")
  Heap Blocks: exact=1
  ->  Bitmap Index Scan on idx_providers_service_type  (cost=0.00..8.02 rows=1 width=0) (actual time=0.015..0.015 rows=2 loops=1)
        Index Cond: (serviceType @> '{electrician}'::varchar[])
Planning Time: 0.082 ms
Execution Time: 0.048 ms
```
*Note: GIN index scan improves performance from 0.152ms to 0.048ms (approx. 3.2x faster).*

### 5. Proof of Persistence Verification
We verified that data persists across app and container restarts:
1. Run the stack using `docker compose up -d`.
2. Open the UI at `http://localhost:5173`, sign up as a new user, and perform a simulated wallet transaction.
3. Stop and remove the containers:
   ```bash
   docker compose down
   ```
4. Restart the stack:
   ```bash
   docker compose up -d
   ```
5. Reload `http://localhost:5173` and log back in. The user data and wallet balance are still loaded correctly from PostgreSQL, proving that the volume `postgres_data` preserves state correctly.

