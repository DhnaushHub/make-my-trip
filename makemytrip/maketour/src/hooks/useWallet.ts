import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/mock-api/apiClient';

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

// Global event emitter for wallet updates
const walletUpdateEvent = new EventTarget();

export const triggerWalletUpdate = () => {
  walletUpdateEvent.dispatchEvent(new Event('wallet-updated'));
};

export const useWallet = () => {
  const { isAuthenticated, user } = useAuth();
  const [walletSummary, setWalletSummary] = useState<WalletSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchWalletSummary = async () => {
    if (!isAuthenticated || !user) {
      setWalletSummary(null);
      return;
    }

    try {
      setLoading(true);
      setError('');
      const summary = await apiRequest<WalletSummary>('/api/wallet/me', {
        retries: 3, // More retries for wallet data
        timeoutMs: 30000, // 30 second timeout for slow networks
      });
      setWalletSummary(summary);
    } catch (err) {
      console.error('Failed to fetch wallet:', err);
      setError(err instanceof Error ? err.message : 'Failed to load wallet data');
      // Don't set walletSummary to null on error, keep existing data
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchWalletSummary();
    
    // Listen for wallet update events
    const handleWalletUpdate = () => {
      void fetchWalletSummary();
    };
    
    walletUpdateEvent.addEventListener('wallet-updated', handleWalletUpdate);
    
    return () => {
      walletUpdateEvent.removeEventListener('wallet-updated', handleWalletUpdate);
    };
  }, [isAuthenticated, user?.id]);

  return {
    walletSummary,
    loading,
    error,
    refetch: fetchWalletSummary,
  };
};
