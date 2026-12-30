import React, { useEffect, useState, useCallback, useRef } from 'react';
import { CheckCircle2, RefreshCw, Wifi, WifiOff, X, Zap } from 'lucide-react';
import { useLoadingStore } from '../../store/useLoadingStore';
import { useBooking } from '../../context/BookingContext';
import { checkBackendHealth, resetCircuitBreaker } from '../../services/mock-api/apiClient';
import './NetworkStatusIndicator.css';

type FlowPhase = 'idle' | 'disconnected' | 'reconnecting' | 'success';

const ConnectionFlowSVG: React.FC<{ phase: Exclude<FlowPhase, 'idle'> }> = ({ phase }) => {
  const isBroken = phase === 'disconnected';
  const isFixing = phase === 'reconnecting';
  const isOk = phase === 'success';

  return (
    <svg
      viewBox="0 0 460 118"
      className="netbot-flow-svg"
      role="img"
      aria-label={
        isBroken
          ? 'Disconnected connection flow animation with NetBot'
          : isFixing
          ? 'NetBot reconnecting the network cable'
          : 'Network connection restored successfully'
      }
    >
      {/* Left Node: User Device */}
      <g transform="translate(22 30)">
        <rect x="0" y="0" width="66" height="48" rx="10" fill="#8ad8e6" stroke="#18313b" strokeWidth="2.5" />
        <rect x="8" y="8" width="50" height="28" rx="5" fill="#fff" stroke="#18313b" strokeWidth="2" />
        <circle cx="33" cy="22" r="6" fill={isOk ? '#5fe3b0' : isFixing ? '#ffe066' : '#f44e2b'} />
        <rect x="18" y="52" width="30" height="6" rx="3" fill="#18313b" />
        <text x="33" y="74" textAnchor="middle" fontSize="10" fontWeight="900" fill="#18313b">
          APP
        </text>
      </g>

      {/* Right Node: Cloud Server */}
      <g transform="translate(372 30)">
        <path
          d="M12 44 C0 44 0 26 14 24 C16 6 42 4 48 20 C62 18 68 38 56 44 Z"
          fill={isOk ? '#5fe3b0' : '#bae6fd'}
          stroke="#18313b"
          strokeWidth="2.5"
        />
        <circle cx="33" cy="31" r="6" fill={isOk ? '#0e3326' : isFixing ? '#f59e0b' : '#f44e2b'} />
        <text x="33" y="74" textAnchor="middle" fontSize="10" fontWeight="900" fill="#18313b">
          SERVER
        </text>
      </g>

      {/* Connection Wire Left & Right */}
      {isBroken ? (
        <>
          <path d="M92 54 L178 54" stroke="#f44e2b" strokeWidth="4.5" strokeLinecap="round" strokeDasharray="8 6" />
          <path d="M282 54 L368 54" stroke="#f44e2b" strokeWidth="4.5" strokeLinecap="round" strokeDasharray="8 6" />
          <g className="netbot-spark">
            <path d="M180 42 L190 50 L182 56 L192 66" stroke="#f59e0b" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M278 42 L268 50 L276 56 L266 66" stroke="#f59e0b" strokeWidth="3" fill="none" strokeLinecap="round" />
          </g>
        </>
      ) : (
        <path
          d="M92 54 L368 54"
          stroke={isOk ? '#10b981' : '#0284c7'}
          strokeWidth="5"
          strokeLinecap="round"
          className={isFixing ? 'netbot-cable-flow' : undefined}
        />
      )}

      {/* Animated Center NetBot */}
      <g transform="translate(194 14)" className="netbot-bot-bob">
        <line x1="36" y1="18" x2="36" y2="6" stroke="#18313b" strokeWidth="3" strokeLinecap="round" />
        <circle
          cx="36"
          cy="5"
          r="5"
          fill={isOk ? '#5fe3b0' : isFixing ? '#ffe066' : '#f44e2b'}
          stroke="#18313b"
          strokeWidth="2"
        />
        <rect x="14" y="46" width="44" height="24" rx="10" fill={isOk ? '#5fe3b0' : '#8ad8e6'} stroke="#18313b" strokeWidth="2.5" />
        <text x="36" y="62" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#18313b">
          {isOk ? 'OK' : isFixing ? 'FIX' : 'SOS'}
        </text>
        <rect x="8" y="16" width="56" height="34" rx="14" fill="#ffffff" stroke="#18313b" strokeWidth="2.5" />
        <rect x="16" y="23" width="40" height="20" rx="8" fill="#18313b" />
        {isBroken ? (
          <>
            <path d="M24 30 L30 36 M30 30 L24 36" stroke="#ff9c87" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M42 30 L48 36 M48 30 L42 36" stroke="#ff9c87" strokeWidth="2.6" strokeLinecap="round" />
          </>
        ) : isOk ? (
          <>
            <path d="M23 35 L27 30 L31 35" stroke="#5fe3b0" strokeWidth="2.6" fill="none" strokeLinecap="round" />
            <path d="M41 35 L45 30 L49 35" stroke="#5fe3b0" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="27" cy="33" r="3.5" fill="#ffe066" />
            <circle cx="45" cy="33" r="3.5" fill="#ffe066" />
          </>
        )}
        <path
          d={isOk ? 'M12 52 L2 36' : 'M12 54 L2 52'}
          stroke="#18313b"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <path
          d={isOk ? 'M60 52 L70 36' : 'M60 54 L70 52'}
          stroke="#18313b"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
};

export const NetworkStatusIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [backendHealth, setBackendHealth] = useState<boolean | null>(null);
  const [phase, setPhase] = useState<FlowPhase>('idle');
  const [progress, setProgress] = useState(0);
  const [statusNote, setStatusNote] = useState('');
  const [dismissed, setDismissed] = useState(false);

  const lastError = useLoadingStore((s) => s.lastError);
  const setLastError = useLoadingStore((s) => s.setLastError);
  const { notify } = useBooking();

  const timersRef = useRef<number[]>([]);
  const mountedRef = useRef(true);
  const notifyRef = useRef(notify);
  notifyRef.current = notify;

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const checkBackend = useCallback(async () => {
    if (!navigator.onLine) return false;
    try {
      const healthy = await checkBackendHealth();
      if (!mountedRef.current) return healthy;
      setBackendHealth(healthy);
      if (healthy && useLoadingStore.getState().lastError) {
        useLoadingStore.getState().setLastError(null);
      }
      return healthy;
    } catch {
      if (mountedRef.current) {
        setBackendHealth(false);
      }
      return false;
    }
  }, []);

  const runRecoveryFlow = useCallback(
    (sourceLabel?: string) => {
      clearTimers();
      setDismissed(false);
      setPhase('reconnecting');
      setProgress(18);
      setStatusNote(sourceLabel || 'NetBot is reconnecting your signal cable & syncing data...');

      const t1 = window.setTimeout(() => {
        setProgress(56);
        setStatusNote('Patching packets and clearing the circuit breaker...');
        resetCircuitBreaker();
        useLoadingStore.getState().setLastError(null);
      }, 650);

      const t2 = window.setTimeout(() => {
        setProgress(90);
        setStatusNote('Almost back online! Verifying your connection...');
      }, 1300);

      const t3 = window.setTimeout(() => {
        setProgress(100);
        setPhase('success');
        setDismissed(true);
        setStatusNote('Connection restored successfully! You are back online.');
        notifyRef.current('Network connection restored successfully.', 'success');
        checkBackend().catch(() => undefined);
      }, 1850);

      const t4 = window.setTimeout(() => {
        setPhase('idle');
      }, 5200);

      timersRef.current.push(t1, t2, t3, t4);
    },
    [checkBackend, clearTimers],
  );

  const triggerDemoDisconnect = () => {
    clearTimers();
    setDismissed(false);
    setPhase('disconnected');
    setProgress(0);
    setStatusNote('Connection dropped! Tap Reconnect to watch NetBot restore the connection flow.');
    notifyRef.current('Network disconnected — click Reconnect to restore.', 'error');
  };

  useEffect(() => {
    mountedRef.current = true;

    const handleOnline = () => {
      setIsOnline(true);
      runRecoveryFlow('Signal detected! NetBot is restoring your connection...');
    };

    const handleOffline = () => {
      clearTimers();
      setIsOnline(false);
      setBackendHealth(null);
      setDismissed(false);
      setPhase('disconnected');
      setProgress(0);
      setStatusNote('You are offline! NetBot is ready to restore your connection.');
      notifyRef.current('You are offline. Please check your internet connection.', 'error');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    checkBackend();
    const interval = window.setInterval(checkBackend, 30000);

    return () => {
      mountedRef.current = false;
      clearTimers();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.clearInterval(interval);
    };
  }, [checkBackend, clearTimers, runRecoveryFlow]);

  // Reset dismissal when a brand-new API error arrives
  useEffect(() => {
    if (lastError) {
      setDismissed(false);
    }
  }, [lastError]);

  // Surface real backend or API errors inside the NetBot card (unless dismissed)
  useEffect(() => {
    if (!dismissed && (lastError || backendHealth === false || !isOnline) && phase === 'idle') {
      const message = !isOnline
        ? 'You are offline! Check your internet and let NetBot reconnect.'
        : lastError || 'Server hiccup detected! Let NetBot restore the connection flow.';
      setPhase('disconnected');
      setProgress(0);
      setStatusNote(message);
    }
  }, [backendHealth, dismissed, isOnline, lastError, phase]);

  const dismiss = () => {
    clearTimers();
    setDismissed(true);
    setLastError(null);
    setPhase('idle');
  };

  const hasIssue = !isOnline || backendHealth === false || Boolean(lastError);

  if (phase === 'idle') {
    return (
      <button
        type="button"
        className="netbot-launcher"
        onClick={triggerDemoDisconnect}
        title="Open NetBot network status & test connection recovery animation"
        aria-label="Open NetBot network status"
      >
        <span className={`netbot-launcher-dot${hasIssue ? ' netbot-launcher-dot--offline' : ''}`} />
        {hasIssue ? <WifiOff size={14} /> : <Wifi size={14} />}
        <span>{hasIssue ? 'NetBot · Check' : 'NetBot'}</span>
      </button>
    );
  }

  return (
    <div
      className={`netbot-card netbot-card--${phase}`}
      role="status"
      aria-live="polite"
    >
      {phase === 'success' && (
        <div className="netbot-confetti" aria-hidden="true">
          {[8, 22, 36, 52, 66, 80, 92].map((left, idx) => (
            <span
              key={left}
              style={{
                left: `${left}%`,
                background: ['#f44e2b', '#ffe066', '#5fe3b0', '#56ccf2'][idx % 4],
                animationDelay: `${idx * 0.06}s`,
              }}
            />
          ))}
        </div>
      )}

      <div className="netbot-top">
        <div className="netbot-title-wrap">
          <span className={`netbot-pill netbot-pill--${phase}`}>
            {phase === 'disconnected' && (
              <>
                <WifiOff size={11} />
                Disconnected
              </>
            )}
            {phase === 'reconnecting' && 'NetBot Repairing'}
            {phase === 'success' && (
              <>
                <CheckCircle2 size={11} />
                Connected!
              </>
            )}
          </span>
          <strong style={{ fontSize: '13.5px', color: '#18313b' }}>NetBot Connection Guard</strong>
        </div>

        <button
          type="button"
          className="netbot-close-btn"
          onClick={dismiss}
          aria-label="Dismiss network status"
        >
          <X size={14} />
        </button>
      </div>

      <div className="netbot-flow-stage">
        <ConnectionFlowSVG phase={phase} />
      </div>

      {phase === 'reconnecting' && (
        <div className="netbot-progress-track" aria-label="Reconnect progress">
          <div className="netbot-progress-fill" style={{ width: `${progress}%` }} />
        </div>
      )}

      <p className="netbot-message">{statusNote}</p>

      <div className="netbot-actions">
        <span style={{ fontSize: '12px', fontWeight: 700, color: '#36525c' }}>
          {phase === 'success'
            ? 'All set — network flow is healthy.'
            : phase === 'reconnecting'
            ? 'Restoring live connection...'
            : 'Tap Reconnect to repair the connection flow.'}
        </span>

        <div className="netbot-btn-group">
          {phase === 'disconnected' && (
            <>
              <button
                type="button"
                className="netbot-btn netbot-btn--primary"
                onClick={() => runRecoveryFlow()}
              >
                <Zap size={13} /> Reconnect
              </button>
              <button type="button" className="netbot-btn netbot-btn--quiet" onClick={dismiss}>
                Dismiss
              </button>
            </>
          )}
          {phase === 'reconnecting' && (
            <button type="button" className="netbot-btn netbot-btn--quiet" disabled>
              <RefreshCw size={13} className="spin" /> Fixing...
            </button>
          )}
          {phase === 'success' && (
            <button type="button" className="netbot-btn netbot-btn--success" onClick={dismiss}>
              <CheckCircle2 size={13} /> Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
