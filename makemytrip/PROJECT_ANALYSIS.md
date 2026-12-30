# Step 01: Existing Project Analysis

**Analysis date:** 2026-12-09  
**Target application:** `makemytrip/` in this workspace  
**Reference clone present in workspace:** `make-my-trip-clone-springboot-main/make-my-trip-clone-springboot-main/`  
**Scope:** analysis only. No application source, dependency manifest, database, or runtime configuration was modified for this step.

## Executive Summary

The target is a full-stack travel discovery and booking-request application, not a blank starter. It combines a Vite/React/TypeScript frontend, a Three.js scene, and a Spring Boot/MongoDB backend. It has dedicated travel search pages, authentication, user-specific bookings, cancellation of pending requests, notifications, search history, and admin functionality.

The platform deliberately avoids claiming real provider availability or confirmed reservations without authorized provider integrations. This is the correct baseline to preserve. The largest roadmap gaps are restaurant search/reservations, cross-mode alternatives, a broad connected destination dataset, cabs/holiday booking requests, provider-backed payments/refunds, QR ticket verification, PDF tickets, and a complete admin catalog workflow.

The supplied destination-gallery screenshot also exposes a UI defect: destination cards use dark overlays with theme-dependent dark text, and image failures are not handled. This is an analysis finding only; no visual changes were made in this step.

## Architecture

### Repository Layout

- Root `pom.xml`, `src/main/java`, and `src/test/java`: Spring Boot backend and tests.
- `maketour/`: Vite frontend, React pages/components, CSS, Three.js assets, local data, and API services.
- `.env.example`, `start-backend.ps1`, `maketour/start-fullstack.ps1`: local configuration and launch support.
- `postman/`: API collections, environments, mocks, flows, and specifications.
- `make-my-trip-clone-springboot-main/`: separate older reference project. Do not treat its nested source as the active target or copy it over the main project.
- `target/` and `maketour/dist/`: generated build output; do not edit by hand.

### Frontend

- Framework: React 18, TypeScript, Vite, React Router.
- Runtime libraries: Three.js, Zustand, and Lucide icons; the active app has a deliberately small package set.
- Routes: home/discovery, flights, trains, hotels, buses, cabs, holidays, bookings, dashboard, wishlist, login/signup/recovery, support, terms/privacy/about, and not-found.
- Shared UI: navigation, mobile dock, search panels, destination/ticket cards, loaders, toasts, error boundary, command palette, and booking drawer.
- Styling: global CSS and design tokens, component-level inline styles, page-specific CSS for buses, animations, font assets, and responsive rules.
- Theme: persisted light/dark mode is now functional from the prior task, but some page/component styles remain hardcoded and need a systematic contrast audit before claiming complete theme coverage.
- External services: destination image/place resolution, geolocation/reverse geocoding, nearby-place lookup, and map/search links. These can fail due to network, CORS, provider limits, or missing APIs.

### Backend

- Framework: Spring Boot 3.4.5, Java 21, Spring Web, Spring Security, Spring Data MongoDB, Bean Validation, and JJWT.
- Layering: controllers and DTOs, services, repositories, Mongo document models, security/JWT, integrations, search validation, and global exception handling.
- Existing API areas: public inventory search for flights/hotels/trains/buses/cabs; authenticated booking requests, reads and cancellation; train-ticket request records; notifications; search history; authentication/profile/password/verification; and admin functions.
- Booking semantics: status is `REQUESTED`; the service explicitly says no provider reservation is confirmed and no payment was processed. Cancellation is limited to pending requests.
- Provider integration: adapters/configuration are gated by environment flags and are disabled unless configured. This is not a live OTA integration by default.

## Database and Data

- Database: MongoDB Atlas is required by the backend launcher; credentials are expected in local `.env`, not source control.
- Current Mongo models cover users, flights, hotels, trains, buses, cabs, bookings, train tickets, notifications, search history, auth sessions/tokens, payments, cancellations, tourism destinations, reviews, and API error logs. There is no restaurant model.
- Compound and unique indexes are declared on several user, route, booking, ticket, and auth fields. Index creation is environment-controlled.
- Seed behavior: `DataSeeder` only runs when `APP_DATA_SEED_ENABLED=true` and only seeds empty collections. Its current catalog has 5 flights, 5 hotels, 4 trains, and 4 buses; it does not seed cabs, restaurants, destinations, or holiday packages.
- Frontend data modules currently contain 38 destination ID entries, 5 flights, 5 hotels, 4 trains, 4 buses, and 3 offers. These are small demo datasets, not the requested 200–300 connected destinations. Frontend and backend seed datasets are separate and are not a single normalized source of truth.
- No database was contacted or changed during this analysis.

## Security and Configuration

- Passwords use BCrypt.
- Authentication uses JWTs in cookies with revocable server-side session state; state-changing requests use CSRF protection.
- CORS origins come from configuration rather than a wildcard.
- Method-level security, protected user-specific booking queries, validation, and structured API errors are present.
- Secrets and Mongo URI are externalized. The actual `.env` was not read or displayed.
- Startup requires Atlas configuration. `start-backend.ps1` also hardcodes local Java and Maven installation paths, which reduces portability.
- Provider API keys must remain server-side and providers must stay disabled until authorized credentials/adapters are available.

## Current Functionality

- Multi-modal inventory search: flights, trains, hotels, buses, and cabs.
- Search result status handling, search validation, paging, and user search history.
- Booking requests and cancellation for flights, hotels, trains, and buses.
- Authentication, profile/password operations, notifications, wishlist, dashboard, and admin endpoints.
- Destination discovery with regional graph views, geolocation, nearby-place discovery, and map links.
- Demo seeding for select inventory, only when explicitly enabled.
- Theme toggle and responsive mobile navigation from the previous completed implementation.

## Incomplete or Non-Functional Areas

- Restaurants: no route, backend model/repository/service/controller, or restaurant seed data.
- Travel alternatives: search services are category-specific; no verified fallback search across transport modes was found.
- Booking coverage: backend booking quote logic handles flight, hotel, train, and bus only; cabs and holiday packages have no booking request support.
- Inventory integrity: the inspected booking path reads listing data and calculates a quote but does not atomically decrement/reserve inventory or protect against concurrent overbooking. This needs a design and tests before inventory-backed booking is expanded.
- Booking calculation: the quote path prices hotels by nights but does not model a requested room count; no complete adult/child, seat-selection, or category-specific fee breakdown was verified.
- Payments/refunds: payment/refund models and request DTOs exist, but no provider-verified payment/refund controller workflow was found. Do not infer completion from the data model alone.
- Tickets: train ticket request records exist; confirmed flight/train/bus digital tickets, secure QR verification, PDF downloads, and print/share flows were not found.
- Admin: current management is narrower than the roadmap's complete CRUD across all catalog categories; verify each role-protected operation before extending it.
- Destination cards: failed remote image loads have no `onError` fallback; card title/region text can be too dark against the deliberately dark photo overlay, as visible in the supplied screenshot.
- Some clickable card surfaces rely on pointer handlers rather than fully semantic keyboard controls; perform an accessibility audit.
- End-to-end behavior depends on MongoDB and is not validated by the currently small unit-test suite.

## UI, Animation, Responsiveness, and Performance

- The original Three.js shader wave is implemented in `maketour/src/components/three/scenes/ScrollStageScene.ts`; its canvas wrapper is `maketour/src/components/three/canvas/WorldCanvas.tsx`. Particle generation is in `maketour/src/components/three/effects/createStarfieldParticles.js`; scene state/types are in `maketour/src/store/useThreeStore.ts` and `maketour/src/types/travel.ts`.
- The wave scene caps renderer pixel ratio, uses reduced-motion input, disposes graphics resources, and skips rendering while the tab is hidden. Preserve the scene implementation during future UI work.
- Destination images use lazy loading, but remote-resolution requests can still fail and successful images depend on external hosts.
- Main pages use mixed inline and CSS styling, making global theme changes harder to apply consistently.
- The mobile navbar overflow and fixed-dock content overlap were corrected in the previous task; keep those constraints in responsive checks.
- Current 3D and interaction costs should be profiled on low-end mobile devices before adding additional 3D scenes or effects.

## Dependencies and Duplication

- Main frontend dependencies are limited to React, React DOM, React Router, Three.js, Zustand, and Lucide. No extra UI framework is needed for the current architecture.
- Backend dependencies match the Spring/Mongo/security approach. Do not migrate to Node/Mongoose solely to match a prompt template.
- The nested reference clone uses Next.js 15/React 19/Redux/Tailwind/Radix and Spring Boot 3.4.1/Java 17, which is not directly compatible with the main frontend architecture.
- A separate `maketour/public/reference-index.html` exists as a reference artifact; verify its intended use before any cleanup. No dependency removals are recommended from this analysis alone.

## Checks and Observed Runtime State

- Frontend TypeScript/Vite production build: passed in the previous verification run.
- Backend Maven tests: 8 tests passed in the previous verification run.
- Editor diagnostics for the main frontend source and backend Java source: no errors reported during this analysis.
- Browser preview showed `/api/health` and cab-search requests returning HTTP 500 while the backend was unavailable; search UI reported the service as unavailable. This is not evidence that the configured full stack fails, but backend-connected user flows cannot be called verified until tested with a healthy Atlas connection.
- React Router emitted non-blocking v7 future-flag warnings.
- No frontend automated unit/E2E test suite was found in the active app's package scripts; backend tests currently cover search-input validation and booking-service unit behavior only.

## Recommended Staged Plan

1. **Step 02, UI:** fix destination card contrast/image fallbacks and audit reusable card, form, and navigation states; preserve existing routes and the wave scene.
2. **Step 03, navigation/themes:** inventory all hardcoded colors, verify light/dark coverage across every route, and check mobile focus/menu behavior.
3. **Step 04, data:** define a normalized, versioned demo dataset with stable destination IDs; connect each mode's listings to those IDs and seed idempotently without overwriting existing records.
4. **Step 05, search:** add tested partial/case-insensitive filters, validated pagination/sorting, and only show alternatives backed by actual available records.
5. **Step 06, pricing:** define category-specific server-owned quotes and validation, including room counts, taxes/fees, passenger/seat limits, and immutable quote/booking price snapshots.
6. **Step 07, maps:** retain current geolocation/nearby fallbacks; add Google Maps only behind documented configuration and restricted keys, with honest sample-data labels.
7. **Step 08, backend/data:** review Mongo indexes and user scoping, add migrations/backfills only where needed, and make booking capacity changes atomic before exposing inventory reservations.
8. **Step 09, booking:** implement idempotency, availability checks, explicit request/confirmation states, cancellation policy, and refund workflow only when a real/demo provider contract is defined.
9. **Step 10, tickets/notifications:** add signed opaque verification tokens and ticket/PDF flows only for booking states that are genuinely eligible; keep personal data out of QR payloads.
10. **Step 11, admin:** extend backend-authorized CRUD and pagination for the approved catalog, with auditability and confirmation for destructive actions.
11. **Step 12, QA:** add frontend unit/component and browser tests, API integration tests with an isolated database, mobile/theme/accessibility checks, and low-end performance profiling.

## Step 01 Outcome

The existing project structure and technology choices are understood. The findings above separate implemented functionality from roadmap goals and identify the first safe work items. **Ready for Step 02 when requested.**
