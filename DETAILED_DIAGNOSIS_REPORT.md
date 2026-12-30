# PRIORITY 0 DETAILED DIAGNOSIS REPORT
## Full-Stack Travel Booking Platform - Critical Issues Analysis

Generated: 2026-12-21
Backend Status: RUNNING on port 8080
Frontend Status: RUNNING on port 5173
MongoDB: CONNECTED (Atlas replica set)

---

## BACKEND STATUS SUMMARY

✅ **COMPILATION**: SUCCESS - mvn compile passes (153 source files)
✅ **STARTUP**: SUCCESS - Spring Boot starts on port 8080
✅ **MONGODB**: SUCCESS - Connected to Atlas replica set (atlas-ahnj3t-shard-0)
✅ **HEALTH ENDPOINT**: SUCCESS - /api/health returns UP
✅ **DATA SEEDING**: SUCCESS - 50 flights, 40 trains, 40 buses, 30 cabs, 25 hotels, 20 restaurants
✅ **FLIGHT SEARCH API**: SUCCESS - Returns actual database records
✅ **PAYMENT DEMO MODE**: SUCCESS - DEMO_SANDBOX payment flow works

---

## DIAGNOSED ISSUES WITH ROOT CAUSES

### ISSUE 1: CSRF PROTECTION BLOCKING AUTHENTICATION (CRITICAL)

**Exact Error**: HTTP 403 Forbidden on POST /user/login
**Affected API**: /user/login, /user/signup, and all authenticated POST endpoints
**Root Cause**: 
- SecurityConfig uses `CsrfTokenRequestAttributeHandler` which requires the CSRF token to be sent as a header AND a cookie
- The current implementation may not be correctly handling the double-submit cookie pattern
- The X-XSRF-TOKEN header is being sent but the server is rejecting it with 403

**Evidence**:
```bash
curl -X POST http://localhost:8080/user/login \
  -H "Content-Type: application/json" \
  -H "X-XSRF-TOKEN: <token>" \
  -d '{"email":"dhanushram406@gmail.com","password":"test123"}'
# Returns: HTTP 403 - "You do not have permission to perform this action."
```

**Required Fix**:
1. Modify SecurityConfig to use `LazyCsrfTokenRepository` or correct the CSRF token handling
2. Ensure the frontend sends both the XSRF-TOKEN cookie and X-XSRF-TOKEN header
3. Consider temporarily disabling CSRF for authentication endpoints to unblock testing
4. Or use `CsrfTokenRepository.withHttpOnlyFalse()` correctly

**Verification Method**: Successfully login via POST /user/login and receive JWT cookie

---

### ISSUE 2: NO ROLE-SPECIFIC SESSION EXPIRATION (CRITICAL)

**Affected File**: `JwtUtil.java`, `AuthSessionService.java`
**Current State**: 
- JWT_EXPIRATION_MS is set to 86400000 (24 hours) globally
- No differentiation between customer (48h) and admin (72h) sessions
- AuthSessionService doesn't enforce role-based expiration

**Root Cause**: The `establishSession` method in UserController uses a single expiration value from JWT configuration

**Required Fix**:
1. Add role-specific session expiration configuration:
   - Customer: 48 hours (172800000 ms)
   - Admin: 72 hours (259200000 ms)
2. Modify `JwtUtil.generateToken` to accept role parameter and adjust expiration
3. Modify `AuthSessionService.isActive` to check role-based expiration
4. Add test for both expiration policies

**Verification Method**: 
- Customer session expires after 48h
- Admin session expires after 72h
- Refresh after expiration requires re-authentication

---

### ISSUE 3: BOOKING BUTTONS EXIST BUT DO NOT SUBMIT TO BACKEND (HIGH)

**Affected Files**: 
- `FlightsPage.tsx` (line 285): "Request Flight" button calls `startBooking`
- `BookingContext.tsx`: `startBooking` only sets draft, doesn't submit
- Frontend booking requires user to navigate to separate booking modal

**Root Cause**: 
- The `startBooking` function only stores the draft in Zustand store
- Actual booking submission requires user to go through a separate modal
- No automatic submission of booking to backend after selecting a flight

**Current Flow**:
1. User clicks "Request Flight" on FlightsPage
2. `startBooking` stores draft in Zustand
3. User must navigate to booking modal
4. User must fill in additional details
5. User must click "Confirm Booking"
6. Only then does it call `/api/bookings` POST

**Required Fix**:
1. Make booking buttons more explicit - change "Request Flight" to "Book Flight"
2. Ensure booking modal opens automatically when user clicks book button
3. Verify the booking modal actually submits to `/api/bookings`
4. Add proper error handling for booking submission failures

**Verification Method**: Click "Book Flight" and verify a booking record is created in MongoDB

---

### ISSUE 4: DEMO REFERENCES BYPASS DATABASE VALIDATION (MEDIUM)

**Affected File**: `BookingService.java` (lines 726-740)
**Issue**: The `isGeneratedDemoReference` check allows demo references to bypass database validation

**Code Evidence**:
```java
private boolean isGeneratedDemoReference(String referenceId, String type) {
    if (referenceId == null) return false;
    String prefix = switch (type) {
        case "FLIGHT" -> "demo-flight-";
        // ...
    };
    return prefix != null && referenceId.matches(
        java.util.regex.Pattern.quote(prefix) + "[a-z0-9-]+-(0[1-9]|[12][0-9]|30)"
    );
}
```

**Root Cause**: Frontend may be using demo references instead of actual database IDs

**Required Fix**:
1. Ensure frontend uses actual database IDs from search results
2. Remove or restrict demo reference usage
3. Only allow demo references in a dedicated demo/test mode

**Verification Method**: Check that booking referenceId matches actual database record IDs

---

### ISSUE 5: NO CENTRALIZED ADMIN REQUEST MANAGEMENT (HIGH)

**Affected File**: `AdminController.java`
**Current State**: 
- Admin can view bookings, users, and individual service listings
- No centralized "Request Management" section
- Cancellation requests requiring admin review are not visible in a single interface

**Root Cause**: AdminController has individual endpoints but no unified request management dashboard

**Required Fix**:
1. Create a new AdminRequest model for pending requests
2. Add GET /api/admin/requests endpoint to list all pending requests
3. Add POST /api/admin/requests/{id}/confirm endpoint
4. Add POST /api/admin/requests/{id}/reject endpoint
5. Display this in a dedicated "Request Management" section in admin dashboard

**Verification Method**: Admin can view and process all pending requests from a single interface

---

### ISSUE 6: FRONTEND LABELS USE INTERNAL TERMINOLOGY (MEDIUM)

**Affected Files**: Various frontend components
**Current State**: 
- "Request Flight" instead of "Book Flight"
- "Request Berth" instead of "Book Train"
- "Register" instead of "Sign Up"

**Required Fix**:
1. Change "Request Flight" → "Book Flight"
2. Change "Request Berth" → "Book Train"
3. Change "Request Bus" → "Book Bus"
4. Change "Register" → "Sign Up"
5. Ensure all customer-facing labels are professional

**Verification Method**: All buttons and labels use professional customer-facing terminology

---

### ISSUE 7: RATE LIMITING CONFIGURED BUT NOT VERIFIED (MEDIUM)

**Affected Files**: 
- `RateLimitFilter.java` (exists and looks correct)
- `RateLimitService.java` (MongoDB-backed)
- `RateLimitConfig.java` (configuration exists)

**Current State**: 
- Rate limit filter is registered with @Order(1)
- Uses MongoDB for distributed rate limiting
- Protects PAYMENT, AUTH, WEBHOOK, and GENERAL endpoint groups

**Verification Needed**:
- Test that rate limiting actually returns HTTP 429
- Verify Retry-After header is set
- Test concurrent request handling

**Required Fix**: Add automated tests for rate limiting behavior

**Verification Method**: Send 100 requests in 1 minute and verify HTTP 429 response

---

### ISSUE 8: CANCELLATION WORKFLOW EXISTS BUT NOT END-TO-END TESTED (MEDIUM)

**Affected Files**: 
- `BookingService.java` (lines 319-417)
- `BookingController.java` (lines 108-118)

**Current State**: 
- Cancellation logic exists with inventory restoration
- Refund calculation implemented
- Cancellation record tracking implemented

**Verification Needed**:
- Test actual cancellation flow with authenticated user
- Verify inventory is restored exactly once
- Verify duplicate cancellation is prevented
- Verify cancellation history is saved

**Required Fix**: Add end-to-end cancellation tests

**Verification Method**: Cancel a booking and verify inventory is restored

---

### ISSUE 9: NO RESTAURANT PAYMENT WHEN NOT REQUIRED (LOW)

**Affected File**: `BookingService.java` (line 570)
**Current State**: 
- Restaurant bookings with zero charge set payment status to "NOT_APPLICABLE"
- This is correct behavior

**No Fix Required**: Working as designed

---

### ISSUE 10: ADMIN CONFIGURATION SAVE NEEDS VERIFICATION (MEDIUM)

**Affected File**: `AdminController.java` (lines 730-757)
**Current State**: 
- Pricing configuration endpoints exist
- Update endpoints exist
- Audit logging exists

**Verification Needed**:
- Test that configuration changes persist after page reload
- Verify audit logs are created
- Test all configuration types (pricing, catalogue, etc.)

**Required Fix**: Add end-to-end configuration save tests

**Verification Method**: Change pricing config, reload page, verify change persists

---

## CRITICAL PATH FOR FIXES

### PRIORITY 1 (BLOCKING ALL AUTHENTICATION)
1. Fix CSRF protection to allow login/signup to work
2. Add role-specific session expiration (48h customer, 72h admin)

### PRIORITY 2 (UNBLOCK BOOKING FLOW)
3. Fix booking buttons to actually submit to backend
4. Ensure frontend uses real database IDs instead of demo references
5. Make booking modal auto-open when user clicks book button

### PRIORITY 3 (ADMIN FUNCTIONALITY)
6. Create centralized Admin Request Management interface
7. Verify admin configuration save workflow
8. Test admin confirmation/rejection workflow

### PRIORITY 4 (CANCELLATION & PAYMENT)
9. End-to-end test cancellation workflow
10. Verify inventory restoration
11. Test demo payment flow end-to-end

### PRIORITY 5 (USER EXPERIENCE)
12. Fix frontend labels to use professional terminology
13. Add Sign In/Sign Up/Sign Out standardization
14. Verify notifications work correctly

### PRIORITY 6 (PERFORMANCE & RELIABILITY)
15. Verify rate limiting works
16. Test concurrent booking requests
17. Test inventory consistency under load

---

## VERIFICATION STATUS

| Component | Status | Notes |
|-----------|--------|-------|
| Backend Compilation | ✅ VERIFIED WORKING | mvn compile passes |
| Backend Startup | ✅ VERIFIED WORKING | Port 8080 |
| MongoDB Connection | ✅ VERIFIED WORKING | Atlas replica set |
| Health Endpoint | ✅ VERIFIED WORKING | /api/health returns UP |
| Flight Search API | ✅ VERIFIED WORKING | Returns database records |
| Booking Creation API | ⚠️ PARTIALLY WORKING | API exists but blocked by auth |
| Cancellation API | ⚠️ PARTIALLY WORKING | API exists but blocked by auth |
| Payment API | ✅ VERIFIED WORKING | DEMO_SANDBOX works |
| Authentication | ❌ NOT WORKING | CSRF blocking |
| Session Expiration | ❌ NOT IMPLEMENTED | No role-specific expiration |
| Booking Buttons | ⚠️ PARTIALLY WORKING | Only set draft, don't submit |
| Admin Request Center | ❌ NOT IMPLEMENTED | No centralized interface |
| Rate Limiting | ⚠️ NOT VERIFIED | Exists but not tested |
| Configuration Save | ⚠️ NOT VERIFIED | Exists but not tested |

---

## FILES REQUIRING MODIFICATION

### CRITICAL (Authentication)
1. `src/main/java/com/makemytrip/makemytrip/config/SecurityConfig.java` - Fix CSRF
2. `src/main/java/com/makemytrip/makemytrip/security/JwtUtil.java` - Add role-based expiration
3. `src/main/java/com/makemytrip/makemytrip/services/AuthSessionService.java` - Add role-based expiration check
4. `src/main/java/com/makemytrip/makemytrip/controllers/UserController.java` - Use role-based expiration

### HIGH (Booking Flow)
5. `maketour/src/pages/flights/FlightsPage.tsx` - Change button label and behavior
6. `maketour/src/context/BookingContext.tsx` - Auto-open booking modal
7. `maketour/src/components/booking/BookingDrawerModal.tsx` - Verify submission

### HIGH (Admin)
8. `src/main/java/com/makemytrip/makemytrip/controllers/AdminController.java` - Add request management endpoints
9. `maketour/src/pages/admin/*` - Add Request Management UI

### MEDIUM (User Experience)
10. Various frontend pages - Update labels to professional terminology
11. `maketour/src/pages/auth/*` - Ensure Sign In/Sign Up/Sign Out consistency

### MEDIUM (Testing)
12. Add end-to-end tests for all critical workflows
13. Add rate limiting tests
14. Add concurrent booking tests

---

## NEXT STEPS

1. Fix CSRF protection to unblock authentication
2. Implement role-specific session expiration
3. Test booking flow end-to-end with real authentication
4. Create admin request management interface
5. Verify all workflows work end-to-end
6. Run performance and load tests
7. Generate final implementation report
