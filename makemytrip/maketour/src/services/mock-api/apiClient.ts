import { readCookieValue } from '../../utils/geoMath';
import { useLoadingStore } from '../../store/useLoadingStore';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || '';
const inflightRequests = new Map<string, Promise<unknown>>();
let csrfTokenRequest: Promise<string> | null = null;

// Network state tracking
let isOnline = navigator.onLine;
const offlineQueue: Array<() => Promise<void>> = [];
let isProcessingQueue = false;

// Circuit breaker state
const circuitBreakerState = {
  failures: 0,
  lastFailureTime: 0,
  isOpen: false,
  resetTimeout: 10000, // 10 seconds (reduced from 30 seconds for faster recovery)
  failureThreshold: 20, // Open after 20 consecutive failures (increased from 10 for more tolerance)
};

// Listen for network changes
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    isOnline = true;
    console.log('Network is back online');
    processOfflineQueue();
  });

  window.addEventListener('offline', () => {
    isOnline = false;
    console.log('Network is offline');
  });
}

// Process queued requests when back online
async function processOfflineQueue() {
  if (isProcessingQueue || offlineQueue.length === 0) return;
  isProcessingQueue = true;

  while (offlineQueue.length > 0 && isOnline) {
    const request = offlineQueue.shift();
    if (request) {
      try {
        await request();
      } catch (error) {
        console.error('Failed to process queued request:', error);
      }
    }
  }

  isProcessingQueue = false;
}

// Circuit breaker - stop making requests if server is consistently failing
async function checkCircuitBreaker(): Promise<boolean> {
  const now = Date.now();

  // Reset circuit breaker if enough time has passed
  if (circuitBreakerState.isOpen && now - circuitBreakerState.lastFailureTime > circuitBreakerState.resetTimeout) {
    // Try a health check before opening the circuit
    try {
      const isHealthy = await checkBackendHealth();
      if (isHealthy) {
        circuitBreakerState.isOpen = false;
        circuitBreakerState.failures = 0;
        console.log('Circuit breaker reset: backend is healthy again');
        return true;
      }
    } catch (error) {
      console.log('Health check failed during circuit breaker reset attempt');
    }
    // If health check fails, still reset based on timeout to allow retries
    circuitBreakerState.isOpen = false;
    circuitBreakerState.failures = 0;
    console.log('Circuit breaker reset automatically after timeout');
  }

  if (circuitBreakerState.isOpen) {
    console.warn('Circuit breaker is open, blocking requests. Will reset after timeout.');
    return false;
  }

  return true;
}

function recordCircuitBreakerFailure() {
  circuitBreakerState.failures++;
  circuitBreakerState.lastFailureTime = Date.now();

  if (circuitBreakerState.failures >= circuitBreakerState.failureThreshold) {
    circuitBreakerState.isOpen = true;
    console.warn('Circuit breaker opened due to repeated failures');
  }
}

function recordCircuitBreakerSuccess() {
  circuitBreakerState.failures = 0;
}

export class ApiRequestError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly isNetworkError: boolean = false,
    public readonly isTimeout: boolean = false
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

export interface ApiRequestOptions extends RequestInit {
  retries?: number;
  timeoutMs?: number;
  dedupeKey?: string;
  skipGlobalLoader?: boolean;
  loadingLabel?: string;
  skipCircuitBreaker?: boolean;
  queueOffline?: boolean;
  cacheResponse?: boolean;
}

export function ensureCsrfToken(): Promise<string> {
  const cookieToken = readCookieValue('XSRF-TOKEN');
  if (cookieToken) return Promise.resolve(cookieToken);
  if (csrfTokenRequest) return csrfTokenRequest;

  const request = (async () => {
    try {
      const response = await fetch(`${BASE_URL}/user/csrf-token`, {
        method: 'GET',
        credentials: 'include',
      });
      if (!response.ok) {
        console.error('CSRF token fetch failed:', response.status, response.statusText);
        throw new ApiRequestError('Unable to initialize request security.', response.status);
      }
      const data = (await response.json()) as { token?: string | null };
      const token = data.token || readCookieValue('XSRF-TOKEN');
      if (!token) {
        console.error('No CSRF token in response or cookie');
        throw new Error('The server did not provide a CSRF token.');
      }
      return token;
    } catch (error) {
      console.error('CSRF token initialization error:', error);
      throw error;
    }
  })();
  csrfTokenRequest = request;
  void request.then(
    () => {
      if (csrfTokenRequest === request) csrfTokenRequest = null;
    },
    () => {
      if (csrfTokenRequest === request) csrfTokenRequest = null;
    }
  );
  return request;
}

export async function checkBackendHealth(): Promise<boolean> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(`${BASE_URL}/api/health`, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    // If health check succeeds, reset circuit breaker
    if (response.ok) {
      recordCircuitBreakerSuccess();
    }
    return response.ok;
  } catch (error) {
    // Don't record circuit breaker failure for health checks
    console.warn('Health check failed:', error);
    return false;
  } finally {
    window.clearTimeout(timer);
  }
}

async function executeFetchOnce<T>(path: string, options: ApiRequestOptions, method: string): Promise<T> {
  // Check network status
  if (!isOnline && !options.queueOffline) {
    throw new ApiRequestError('You are currently offline. Please check your internet connection.', 0, true, false);
  }

  // Check circuit breaker (skip for health check and config requests)
  const skipCircuitBreaker = options.skipCircuitBreaker || path.includes('/api/health') || path.includes('/api/config');
  if (!skipCircuitBreaker && !(await checkCircuitBreaker())) {
    throw new ApiRequestError('Service temporarily unavailable. The server may be experiencing issues. Please wait a moment and try again, or refresh the page.', 503, false, false);
  }

  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('Accept', 'application/json');

  // Avoid sending Cache-Control request header (triggers CORS preflight failures on cross-origin dev requests);
  // use Fetch's native cache option instead.
  const cacheMode: RequestCache | undefined =
    method === 'GET' && !options.cacheResponse ? 'no-store' : options.cache;

  if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
    try {
      headers.set('X-XSRF-TOKEN', await ensureCsrfToken());
    } catch (error) {
      console.error('Failed to get CSRF token:', error);
      throw new ApiRequestError('Failed to initialize security token. Please refresh the page.', 403, false, false);
    }
  }

  const controller = new AbortController();
  const timeoutMs = Number(options.timeoutMs || import.meta.env.VITE_API_TIMEOUT_MS || 30000); // Increased to 30s for slow networks
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  
  try {
    const startTime = Date.now();
    response = await fetch(`${BASE_URL}${path}`, {
      ...options,
      method,
      headers,
      cache: cacheMode,
      credentials: 'include',
      signal: options.signal || controller.signal,
    });
    const duration = Date.now() - startTime;
    
    // Log slow requests
    if (duration > 5000) {
      console.warn(`Slow request detected: ${method} ${path} took ${duration}ms`);
    }
  } catch (error) {
    window.clearTimeout(timeout);
    
    if (error instanceof DOMException && error.name === 'AbortError') {
      if (!skipCircuitBreaker) recordCircuitBreakerFailure();
      throw new ApiRequestError('The request timed out. Please check your connection and try again.', 408, false, true);
    }
    
    if (!skipCircuitBreaker) recordCircuitBreakerFailure();
    throw new ApiRequestError('Network unavailable. Please check your internet connection and retry.', 0, true, false);
  } finally {
    window.clearTimeout(timeout);
  }

  if (!response.ok) {
    // Record failure for circuit breaker (only for 503 and 504)
    if (!skipCircuitBreaker && (response.status === 503 || response.status === 504)) {
      recordCircuitBreakerFailure();
    }

    let errorMessage = `Request failed (${response.status})`;
    try {
      const payload = await response.json();
      if (payload?.fields && typeof payload.fields === 'object') {
        const fieldErrors = Object.entries(payload.fields)
          .map(([field, message]) => `${field}: ${message}`)
          .join(' · ');
        if (fieldErrors) errorMessage = fieldErrors;
      }
      if (errorMessage === `Request failed (${response.status})`) {
        if (typeof payload?.message === 'string' && payload.message.trim()) {
          errorMessage = payload.message;
        } else if (typeof payload?.error === 'string' && payload.error.trim()) {
          errorMessage = payload.error;
        }
      }
    } catch {
      // Response might not carry JSON
    }
    throw new ApiRequestError(errorMessage, response.status, false, false);
  }

  // Record success for circuit breaker
  if (!skipCircuitBreaker) recordCircuitBreakerSuccess();

  if (response.status === 204) {
    return undefined as T;
  }
  return response.json() as Promise<T>;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const dedupeKey = options.dedupeKey ?? (method === 'GET' ? `GET:${path}` : '');
  if (dedupeKey && inflightRequests.has(dedupeKey)) {
    return inflightRequests.get(dedupeKey) as Promise<T>;
  }

  // Increased retries for slow networks
  const maxRetries = options.retries ?? (method === 'GET' ? 3 : 2);
  const taskId = `${method}:${path}:${Date.now()}:${Math.random().toString(36).slice(2, 6)}`;
  const store = useLoadingStore.getState();

  const run = (async () => {
    if (!options.skipGlobalLoader) {
      store.startTask(taskId, options.loadingLabel || 'Syncing travel services...');
    }
    try {
      let attempt = 0;
      while (true) {
        try {
          const result = await executeFetchOnce<T>(path, options, method);
          // Clear error on successful request
          if (store.lastError) store.setLastError(null);
          return result;
        } catch (err) {
          // Retry on network errors, timeouts, and server errors
          const retryableError = err instanceof ApiRequestError && 
            (err.isNetworkError || err.isTimeout || err.status === 0 || err.status === 408 || err.status >= 502);
          
          if (attempt < maxRetries && retryableError) {
            attempt += 1;
            // Exponential backoff with jitter: 1s, 2s, 4s, 8s
            const backoffMs = Math.min(1000 * Math.pow(2, attempt - 1) + Math.random() * 500, 8000);
            console.log(`Retrying request (attempt ${attempt}/${maxRetries}) after ${backoffMs}ms: ${method} ${path}`);
            await new Promise((res) => window.setTimeout(res, backoffMs));
            continue;
          }
          
          // Set last error for UI display
          if (err instanceof ApiRequestError) {
            store.setLastError(err.message);
          }
          throw err;
        }
      }
    } finally {
      if (!options.skipGlobalLoader) {
        store.finishTask(taskId);
      }
      if (dedupeKey) {
        inflightRequests.delete(dedupeKey);
      }
    }
  })();

  if (dedupeKey) {
    inflightRequests.set(dedupeKey, run);
  }
  return run;
}

// Helper function to check if offline
export function isNetworkOffline(): boolean {
  return !isOnline;
}

// Helper function to get network status
export function getNetworkStatus(): { online: boolean; offlineQueueLength: number } {
  return {
    online: isOnline,
    offlineQueueLength: offlineQueue.length,
  };
}

// Helper to reset circuit breaker (for testing or manual recovery)
export function resetCircuitBreaker() {
  circuitBreakerState.failures = 0;
  circuitBreakerState.isOpen = false;
  circuitBreakerState.lastFailureTime = 0;
  console.log('Circuit breaker manually reset');
}

// Helper to check if circuit breaker is open
export function isCircuitBreakerOpen(): boolean {
  // Auto-reset if timeout has passed
  if (circuitBreakerState.isOpen && Date.now() - circuitBreakerState.lastFailureTime > circuitBreakerState.resetTimeout) {
    resetCircuitBreaker();
  }
  return circuitBreakerState.isOpen;
}

// Initialize circuit breaker - check backend health on app load and reset if healthy
export async function initializeCircuitBreaker(): Promise<void> {
  const isHealthy = await checkBackendHealth();
  if (isHealthy && circuitBreakerState.isOpen) {
    resetCircuitBreaker();
    console.log('Circuit breaker reset on initialization: backend is healthy');
  }
}
