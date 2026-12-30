# Runtime Validation Report

**Generated:** 2026-12-21  
**Target:** `C:\Users\DHANUSH\OneDrive\Desktop\Intern_Project\makemytrip`

## Summary

| Check | Result | Evidence |
|---|---|---|
| Frontend build and TypeScript check | PASS | `npm run build` |
| Frontend tests | PASS | 39 tests across 8 files |
| Backend tests | PASS | `mvn test`: 176 discovered, 173 passed, 3 opt-in Selenium tests skipped, 0 failures |
| Rate-limit regression tests | PASS | `mvn '-Dtest=PaymentRateLimitTest,RateLimitFilterTest' test`: 16 tests |
| Selenium browser tests | PASS | 3 passed: login page/backend status, protected-route redirect, invalid-login error; rerun after fix |
| Backend startup | PASS | Restarted with `start-backend.ps1`; `http://localhost:8080/api/health` returned 200 |
| Train search API | PASS | Mumbai → Goa search returned `RESULTS` with 5 stored listings |
| Live train search UI | PASS | Reloaded `/trains`, clicked “Find Trains”; results rendered and no 429 responses were observed |
| Vite API proxy | PASS | `/api/health` and `/user/csrf-token` returned 200; CSRF token was present |
| Machine-specific source paths | PASS | No hard-coded user/home paths found in Java or frontend source |

## Fixes covered

- Normalized the payment-initiation response from `providerOrderId` to the `orderId` expected by demo-payment verification.
- Replaced the generic validation error with field-level details when the API supplies them.
- Added regression tests for payment order-ID normalization and validation-detail handling.
- Separated pricing traffic from the general request limit, exempted safe search/health/CSRF reads and preflight requests, and corrected token-bucket recovery to refill the full configured capacity after one minute.
- Coalesced concurrent CSRF initialization and identical pricing quote requests. Search now identifies HTTP 429 responses as rate limiting rather than reporting the backend as offline.
- Added opt-in Selenium tests in Java. Run them with:

```powershell
mvn '-Dselenium=true' '-Dfrontend.baseUrl=http://localhost:5173' '-Dtest=LoginPageSeleniumTest,ProtectedRouteSeleniumTest,InvalidLoginSeleniumTest' test
```

## Known gaps

- Docker was unavailable, so no Docker-backed database integration tier was run.
- Tests did not execute a real Razorpay transaction or an authenticated end-to-end demo payment against production data.
- The dedicated Playwright runner could not launch because its Chromium executable was missing (`browserType.launch: Executable doesn't exist`); live browser verification was completed through the existing VS Code browser page instead.
- The project was validated with focused builds and suites; this does not certify every possible application behavior or deployment configuration.
- No source files or folders were deleted because no candidates could be proven unused and safe to remove.
