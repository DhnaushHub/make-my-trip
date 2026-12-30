import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, Gift, History, RefreshCw, Sparkles, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useBooking } from '../context/BookingContext';
import { apiRequest } from '../services/mock-api/apiClient';
import { triggerWalletUpdate } from '../hooks/useWallet';
import { RetryButton } from '../components/network/RetryButton';
import { useCardLimit, ViewMoreControl } from '../components/ui/ViewMoreControl';

interface WalletSummary {
  walletId: string;
  userId: string;
  currency: string;
  balanceInPaise: number;
  balanceInRupees: number;
  totalCreditedInPaise: number;
  totalCreditedInRupees: number;
  totalDebitedInPaise: number;
  totalDebitedInRupees: number;
  totalRefundedInPaise: number;
  totalRefundedInRupees: number;
  walletStatus: string;
  isActive: boolean;
}

interface WalletTransaction {
  id: string;
  transactionReference: string;
  userId: string;
  walletId: string;
  bookingId?: string;
  bookingReference?: string;
  transactionType: string;
  amountInPaise: number;
  balanceBeforeInPaise: number;
  balanceAfterInPaise: number;
  transactionStatus: string;
  description: string;
  createdAt: string;
}

interface BonusEligibility {
  firstBonus: {
    eligible: boolean;
    amountInPaise: number;
    amountInRupees: number;
    status: string;
  };
  sevenDayBonus: {
    eligible: boolean;
    amountInPaise: number;
    amountInRupees: number;
    status: string;
    eligibilityDate?: string;
  };
  totalClaimedInPaise: number;
  totalClaimedInRupees: number;
  maxWelcomeBonusInPaise: number;
  maxWelcomeBonusInRupees: number;
  canClaimMore: boolean;
}

export const WalletPage: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  const { notify, refreshNotifications } = useBooking();
  const [walletSummary, setWalletSummary] = useState<WalletSummary | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [bonusEligibility, setBonusEligibility] = useState<BonusEligibility | null>(null);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(false);
  const [error, setError] = useState('');
  const txLimit = useCardLimit(transactions.length);

  const fetchWalletData = useCallback(async () => {
    if (!isAuthenticated || !user) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError('');

      const [summaryRes, txRes, bonusRes] = await Promise.allSettled([
        apiRequest<WalletSummary>('/api/wallet/me'),
        apiRequest<{ content?: WalletTransaction[] }>('/api/wallet/me/transactions?page=0&size=20'),
        apiRequest<BonusEligibility>('/api/wallet/me/rewards'),
      ]);

      const errors: string[] = [];

      if (summaryRes.status === 'fulfilled') {
        setWalletSummary(summaryRes.value);
      } else {
        errors.push(
          summaryRes.reason instanceof Error
            ? summaryRes.reason.message
            : 'Failed to load wallet balance.'
        );
      }

      if (txRes.status === 'fulfilled') {
        setTransactions(txRes.value.content || []);
      } else {
        errors.push(
          txRes.reason instanceof Error
            ? txRes.reason.message
            : 'Failed to load wallet transactions.'
        );
      }

      if (bonusRes.status === 'fulfilled') {
        setBonusEligibility(bonusRes.value);
      } else {
        errors.push(
          bonusRes.reason instanceof Error
            ? bonusRes.reason.message
            : 'Failed to load bonus eligibility.'
        );
      }

      if (errors.length > 0) {
        setError(errors[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load wallet data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    void fetchWalletData();
  }, [fetchWalletData]);

  const claimBonus = async (type: 'WELCOME_FIRST' | 'WELCOME_SEVEN_DAY') => {
    if (!user) return;

    try {
      setClaiming(true);
      setError('');

      const data = await apiRequest<{ success?: boolean; message?: string; newBalance?: WalletSummary }>(
        `/api/wallet/me/claim-bonus?type=${encodeURIComponent(type)}`,
        { method: 'POST' }
      );

      if (data.success !== false) {
        // Trigger global wallet update event and sync notifications so the new credit alert appears immediately
        triggerWalletUpdate();
        notify(data.message || 'Bonus claimed successfully!', 'success');
        await Promise.all([fetchWalletData(), refreshNotifications()]);
      } else {
        const msg = data.message || 'Failed to claim bonus';
        setError(msg);
        notify(msg, 'error');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to claim bonus. Please try again.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setClaiming(false);
    }
  };

  const formatRupees = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'WELCOME_BONUS':
      case 'PROGRESSIVE_BONUS':
        return <Gift size={18} />;
      case 'BOOKING_DEBIT':
        return <TrendingDown size={18} />;
      case 'CANCELLATION_REFUND':
        return <TrendingUp size={18} />;
      case 'ADMIN_ADJUSTMENT':
        return <RefreshCw size={18} />;
      default:
        return <Wallet size={18} />;
    }
  };

  const getTransactionColor = (type: string) => {
    switch (type) {
      case 'WELCOME_BONUS':
      case 'PROGRESSIVE_BONUS':
      case 'CANCELLATION_REFUND':
        return 'var(--success-text)';
      case 'BOOKING_DEBIT':
        return 'var(--danger-text)';
      default:
        return 'var(--cloud)';
    }
  };

  if (!isAuthenticated) {
    return (
      <section className="section shell">
        <div className="glass-panel" style={{ padding: 'clamp(24px, 5vw, 48px)', textAlign: 'center' }}>
          <Wallet size={64} style={{ color: 'var(--accent-text)', marginBottom: '24px' }} />
          <h2 style={{ fontSize: '2rem', marginBottom: '16px' }}>Sign In to Access Your Wallet</h2>
          <p className="muted" style={{ marginBottom: '24px' }}>
            You need to be signed in to view your demo wallet balance, claim bonuses, and view transactions.
          </p>
          <Link to="/auth/login" className="button button-coral" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            Sign In
          </Link>
        </div>
      </section>
    );
  }

  if (loading) {
    return (
      <section className="section shell">
        <div style={{ display: 'grid', placeItems: 'center', minHeight: '400px' }}>
          <RefreshCw size={48} style={{ animation: 'radarSpin 1s linear infinite', color: 'var(--accent-text)' }} />
        </div>
      </section>
    );
  }

  if (error && !walletSummary) {
    return (
      <section className="section shell">
        <RetryButton
          onRetry={fetchWalletData}
          error={error}
          style={{ minHeight: '400px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}
        >
          Reload Wallet Data
        </RetryButton>
      </section>
    );
  }

  return (
    <section className="section shell" style={{ display: 'grid', gap: '24px' }}>
      <div>
        <div className="eyebrow">Demo Wallet System</div>
        <h1 className="display" style={{ marginTop: '10px', fontSize: 'clamp(2rem, 4vw, 3.2rem)' }}>
          <Wallet size={32} color="var(--accent-text)" style={{ marginRight: '12px' }} />
          My Demo Wallet
        </h1>
        <p className="muted">Manage your demo rupees, claim welcome bonuses, and track all transactions.</p>
      </div>

      {error && (
        <div className="glass-panel" style={{ padding: '16px', background: 'var(--danger-soft)', color: 'var(--danger-text)', borderRadius: '12px' }}>
          {error}
        </div>
      )}

      {/* Wallet Summary Card */}
      {walletSummary && (
        <div className="glass-panel" style={{
          padding: 'clamp(18px, 4vw, 32px)',
          background: 'linear-gradient(135deg, var(--accent-soft), var(--panel-background))',
          borderRadius: '24px',
          position: 'relative',
          overflow: 'hidden',
        }}>
          <div style={{ position: 'absolute', top: '-50%', right: '-20%', width: '300px', height: '300px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(11, 109, 124, 0.1), transparent 70%)' }} />
          <div style={{ position: 'relative', zIndex: 1, display: 'grid', gap: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <div className="muted" style={{ fontSize: '14px', marginBottom: '8px' }}>Available Balance</div>
                <div style={{ fontSize: 'clamp(2.5rem, 5vw, 4rem)', fontWeight: 800, color: 'var(--accent-text)', fontFamily: 'var(--serif)' }}>
                  {formatRupees(walletSummary.balanceInRupees)}
                </div>
                <div className="muted" style={{ fontSize: '12px', marginTop: '4px' }}>DEMO RUPEES ONLY</div>
              </div>
              <CreditCard size={48} style={{ color: 'var(--accent-text)' }} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))', gap: '16px' }}>
              <div style={{ padding: '16px', background: 'var(--glass)', borderRadius: '16px' }}>
                <div className="muted" style={{ fontSize: '12px', marginBottom: '4px' }}>Total Credited</div>
                <div style={{ fontSize: '18px', fontWeight: 700, color: 'var(--success-text)' }}>
                  {formatRupees(walletSummary.totalCreditedInRupees)}
                </div>
              </div>
              <div style={{ padding: '16px', background: 'var(--glass)', borderRadius: '16px' }}>
                <div className="muted" style={{ fontSize: '12px', marginBottom: '4px' }}>Total Spent</div>
                <div style={{ fontSize: '18px', fontWeight: 700, color: 'var(--danger-text)' }}>
                  {formatRupees(walletSummary.totalDebitedInRupees)}
                </div>
              </div>
              <div style={{ padding: '16px', background: 'var(--glass)', borderRadius: '16px' }}>
                <div className="muted" style={{ fontSize: '12px', marginBottom: '4px' }}>Total Refunded</div>
                <div style={{ fontSize: '18px', fontWeight: 700, color: 'var(--accent-text)' }}>
                  {formatRupees(walletSummary.totalRefundedInRupees)}
                </div>
              </div>
            </div>

            {!walletSummary.isActive && (
              <div style={{ padding: '12px 16px', background: 'var(--danger-soft)', color: 'var(--danger-text)', borderRadius: '12px', fontSize: '14px' }}>
                Wallet Status: {walletSummary.walletStatus}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bonus Section */}
      {bonusEligibility && (
        <div className="glass-panel" style={{ padding: '24px', borderRadius: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
            <Sparkles size={24} color="var(--coral)" />
            <h2 style={{ fontSize: '1.5rem', margin: 0 }}>Welcome Bonus</h2>
          </div>

          <div style={{ display: 'grid', gap: '16px' }}>
            {/* First Bonus */}
            <div style={{
              padding: '20px',
              border: `2px solid ${bonusEligibility.firstBonus.eligible ? 'var(--coral)' : 'var(--line)'}`,
              borderRadius: '16px',
              background: bonusEligibility.firstBonus.eligible ? 'rgba(244, 78, 43, 0.05)' : 'var(--glass)',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
                <div>
                  <div style={{ fontSize: '18px', fontWeight: 700, marginBottom: '4px' }}>
                    First Login Bonus
                  </div>
                  <div className="muted" style={{ fontSize: '14px' }}>
                    Claim on your first login
                  </div>
                </div>
                <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--coral)' }}>
                  {formatRupees(bonusEligibility.firstBonus.amountInRupees)}
                </div>
              </div>
              {bonusEligibility.firstBonus.eligible ? (
                <button
                  type="button"
                  onClick={() => claimBonus('WELCOME_FIRST')}
                  disabled={claiming}
                  className="button button-coral"
                  style={{ width: '100%' }}
                >
                  <Gift size={16} />
                  {claiming ? 'Claiming...' : 'Claim Bonus'}
                </button>
              ) : (
                <div style={{ padding: '12px', background: 'var(--glass)', borderRadius: '12px', textAlign: 'center', fontSize: '14px' }}>
                  {bonusEligibility.firstBonus.status === 'CLAIMED' ? '✓ Already Claimed' : 'Not Eligible'}
                </div>
              )}
            </div>

            {/* Seven-Day Bonus */}
            <div style={{
              padding: '20px',
              border: `2px solid ${bonusEligibility.sevenDayBonus.eligible ? 'var(--coral)' : 'var(--line)'}`,
              borderRadius: '16px',
              background: bonusEligibility.sevenDayBonus.eligible ? 'rgba(244, 78, 43, 0.05)' : 'var(--glass)',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
                <div>
                  <div style={{ fontSize: '18px', fontWeight: 700, marginBottom: '4px' }}>
                    Seven-Day Milestone Bonus
                  </div>
                  <div className="muted" style={{ fontSize: '14px' }}>
                    Available 7 days after account creation
                  </div>
                </div>
                <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--coral)' }}>
                  {formatRupees(bonusEligibility.sevenDayBonus.amountInRupees)}
                </div>
              </div>
              {bonusEligibility.sevenDayBonus.eligible ? (
                <button
                  type="button"
                  onClick={() => claimBonus('WELCOME_SEVEN_DAY')}
                  disabled={claiming}
                  className="button button-coral"
                  style={{ width: '100%' }}
                >
                  <Gift size={16} />
                  {claiming ? 'Claiming...' : 'Claim Bonus'}
                </button>
              ) : (
                <div style={{ padding: '12px', background: 'var(--glass)', borderRadius: '12px', textAlign: 'center', fontSize: '14px' }}>
                  {bonusEligibility.sevenDayBonus.status === 'CLAIMED' ? '✓ Already Claimed' :
                   bonusEligibility.sevenDayBonus.eligibilityDate ? `Eligible from ${new Date(bonusEligibility.sevenDayBonus.eligibilityDate).toLocaleDateString()}` : 'Not Eligible'}
                </div>
              )}
            </div>

            {/* Progress */}
            <div style={{ padding: '16px', background: 'var(--glass)', borderRadius: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span className="muted">Bonus Progress</span>
                <span style={{ fontWeight: 700 }}>
                  {formatRupees(bonusEligibility.totalClaimedInRupees)} / {formatRupees(bonusEligibility.maxWelcomeBonusInRupees)}
                </span>
              </div>
              <div style={{ height: '8px', background: 'var(--line)', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{
                  height: '100%',
                  width: `${bonusEligibility.maxWelcomeBonusInPaise > 0 ? Math.min(100, (bonusEligibility.totalClaimedInPaise / bonusEligibility.maxWelcomeBonusInPaise) * 100) : 0}%`,
                  background: 'var(--coral)',
                  borderRadius: '4px',
                  transition: 'width 0.3s ease',
                }} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Transaction History */}
      <div className="glass-panel" style={{ padding: '24px', borderRadius: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <History size={24} color="var(--accent-text)" />
            <h2 style={{ fontSize: '1.5rem', margin: 0 }}>Transaction History</h2>
          </div>
          <button
            type="button"
            onClick={fetchWalletData}
            className="button button-quiet"
            style={{ minHeight: '36px', padding: '0 12px' }}
          >
            <RefreshCw size={16} />
          </button>
        </div>

        {transactions.length === 0 ? (
          <div style={{ padding: '48px', textAlign: 'center', color: 'var(--silver)' }}>
            <Wallet size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
            <p>No transactions yet</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '12px' }}>
            {transactions.slice(0, txLimit.limit).map((tx) => (
              <div
                key={tx.id}
                style={{
                  padding: 'clamp(12px, 3vw, 16px)',
                  border: '1px solid var(--line)',
                  borderRadius: '12px',
                  background: 'var(--glass)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '14px',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: '1 1 210px', minWidth: 0 }}>
                  <div style={{
                    width: '44px',
                    height: '44px',
                    flexShrink: 0,
                    display: 'grid',
                    placeItems: 'center',
                    borderRadius: '12px',
                    background: 'var(--surface-soft)',
                    color: getTransactionColor(tx.transactionType),
                  }}>
                    {getTransactionIcon(tx.transactionType)}
                  </div>

                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, marginBottom: '4px', overflowWrap: 'anywhere' }}>{tx.description}</div>
                    <div className="muted" style={{ fontSize: '12px', overflowWrap: 'anywhere' }}>
                      {tx.bookingReference && `Booking: ${tx.bookingReference} · `}
                      Ref: {tx.transactionReference}
                    </div>
                    <div className="muted" style={{ fontSize: '11px' }}>
                      {new Date(tx.createdAt).toLocaleString()}
                    </div>
                  </div>
                </div>

                <div style={{ textAlign: 'right', marginLeft: 'auto' }}>
                  <div style={{
                    fontSize: '18px',
                    fontWeight: 700,
                    color: getTransactionColor(tx.transactionType),
                  }}>
                    {tx.amountInPaise >= 0 ? '+' : '-'}{formatRupees(Math.abs(tx.amountInPaise) / 100)}
                  </div>
                  <div className="muted" style={{ fontSize: '12px' }}>
                    {tx.transactionStatus}
                  </div>
                </div>
              </div>
            ))}
            <ViewMoreControl
              total={transactions.length}
              visible={txLimit.limit}
              onViewMore={txLimit.showMore}
              onShowLess={txLimit.showLess}
              label="transactions"
            />
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </section>
  );
};

export default WalletPage;
