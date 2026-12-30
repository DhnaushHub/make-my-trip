# MakeMyTrip Travel Platform

Full-stack travel platform with a React/Vite/Three.js frontend and Spring Boot/MongoDB backend.

## Local setup

The backend requires a JDK 21 or later and Apache Maven. The startup script finds Maven through `MAVEN_HOME` or `PATH`; make sure Maven's `bin` directory is on `PATH` or set `MAVEN_HOME` to the Maven installation directory.

### 1. Configure backend

```powershell
Copy-Item .env.example .env
```

Set `MONGODB_URI` and `JWT_SECRET` in `.env`. MongoDB Atlas is required by the backend startup script. Do not commit populated credentials.

### 2. Configure frontend

```powershell
cd maketour
Copy-Item .env.example .env
npm install
```

The default API base is `http://localhost:8080`.

### 3. Start the full stack

```powershell
cd maketour
npm run dev
```

Frontend: `http://localhost:5173`  
Backend: `http://localhost:8080`

## Provider integrations

Flight, train, bus, hotel, cab, payment, SMS, and SMTP providers are not claimed live without credentials and an authorized adapter. Keep provider flags disabled until connected. Search responses should clearly indicate `LIVE`, `DEMO`, or `UNAVAILABLE` in the UI.

When catalog search is unavailable or has fewer than 30 listings, the frontend supplements results with up to 30 generated local SAMPLE / DEMO options per category for flights, trains, buses, cabs, hotels, and restaurants (active filters can reduce the count). Their prices are illustrative demo estimates, not live inventory or provider quotes. Search, filters, and quote previews work without the backend; submitting a booking and payment still requires the configured backend and an authenticated account. The admin payment screen summarizes backend payment records and is explicitly marked TEST / DEMO.

## Production environment

- Set `APP_AUTH_COOKIE_SECURE=true` behind HTTPS.
- Set CORS origins to exact production frontend origins.
- Use a long random JWT secret and keep it server-side.
- Set MongoDB auto-index creation after the Atlas connection is verified.
- Configure `VITE_API_BASE_URL` to the public backend origin.
- Set `VITE_API_TIMEOUT_MS` to an appropriate network timeout.

## Verification

```powershell
cd maketour
npm run build

cd ..
mvn test
```

The existing 3D wave implementation is in `maketour/src/components/three/scenes/ScrollStageScene.ts` and is preserved. It should not be replaced or have its geometry, shader motion, or animation changed.
