# Scaling Architecture Blueprint (Toward 1,000,000 Concurrent Users)

> **Important reality check:** No single laptop or single Spring Boot server can sustain 1,000,000 simultaneous logins on its own. Code-level optimizations prevent crashes and maximize throughput per instance, while true 1M-user scale requires horizontal cloud infrastructure.

## Implemented in Code (Single-Node Hardening)
- **Java 21 Virtual Threads** (`spring.threads.virtual.enabled=true`) so I/O-bound auth & MongoDB calls do not exhaust OS thread pools.
- **Tomcat Tuning** (`max-connections=10000`, `accept-count=1000`, `threads.max=400`, `connection-timeout=10s`, `keep-alive-timeout=15s`).
- **Graceful Shutdown** (`server.shutdown=graceful`, `timeout-per-shutdown-phase=20s`) to drain in-flight requests cleanly during deploys/restarts.
- **HTTP GZIP Compression** (`server.compression.enabled=true`) for faster mobile & tablet payloads.
- **Bounded Session Verification Cache** in `AuthSessionService.java` (30s TTL, max 50,000 entries, auto-eviction, immediate invalidation on `revoke`/`revokeAllForUser`) to eliminate per-request MongoDB lookups while preventing `OutOfMemoryError`.
- **Circuit Breaker, Retries & NetBot UI** in `maketour/src/services/mock-api/apiClient.ts` and `NetworkStatusIndicator.tsx`.
- **Rate Limiting** via `RateLimitConfig.java` to shield login, payment, and search endpoints from traffic spikes and abuse.

## Production Infrastructure Required for 1M Concurrent Users

```text
Users (Mobile / Tablet / Desktop)
        │
        ▼
  CDN / Edge WAF (Cloudflare / CloudFront)  ← Static React build, DDoS & bot protection
        │
        ▼
  Load Balancer (ALB / Nginx / Envoy)       ← TLS termination, health checks (/api/health)
        │
        ├──► Spring Boot Pod #1..#N (K8s HPA autoscale on CPU/latency)
        │         ├── Redis Cluster (shared session cache + distributed rate limiting)
        │         └── MongoDB Atlas M60+ / Sharded Cluster (read replicas, secondary reads)
        │
        └──► Message Queue (Kafka / SQS)    ← Async notifications, PDFs, emails, analytics
```

### Recommended Next Steps Before Production Launch
1. **Replace in-memory session cache with Redis** so revocation is instantaneous across *all* Spring Boot pods.
2. **Move rate limiting to Redis** (atomic Lua token bucket) instead of MongoDB writes under login spikes.
3. **Add `spring-boot-starter-actuator` + Prometheus/Grafana** for real-time p95 latency, JVM heap, and thread metrics.
4. **Enable MongoDB Atlas indexes** (`MONGODB_AUTO_INDEX_CREATION=true` during controlled deploy or run explicit index migration) and configure `maxPoolSize`, `socketTimeoutMS`, and `readPreference=secondaryPreferred` on read-heavy catalog queries.
5. **Load-test with `k6` or Gatling** before go-live (never rely on assumptions for concurrency targets).
