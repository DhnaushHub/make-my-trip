import { useEffect, useRef, useState } from 'react';
import { PricingQuoteResponse } from '../types/pricing';

interface UsePricingQuoteResult {
  quote: PricingQuoteResponse | null;
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

/**
 * Fetches an authoritative backend pricing quote and prevents stale responses
 * from out-of-order requests from overwriting newer selections.
 */
export function usePricingQuote(
  fetcher: (() => Promise<PricingQuoteResponse>) | null,
  depsKey: string
): UsePricingQuoteResult {
  const [quote, setQuote] = useState<PricingQuoteResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(fetcher));
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);
  const sequenceRef = useRef(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    const currentFetcher = fetcherRef.current;
    if (!currentFetcher || !depsKey) {
      setQuote(null);
      setLoading(false);
      setError(null);
      return;
    }

    const requestId = ++sequenceRef.current;
    setLoading(true);
    setError(null);
    // Clear previous quote immediately so stale totals are never displayed while refreshing.
    setQuote(null);

    currentFetcher()
      .then((result) => {
        if (sequenceRef.current !== requestId) return;
        setQuote(result);
        setError(null);
      })
      .catch((caught: unknown) => {
        if (sequenceRef.current !== requestId) return;
        setQuote(null);
        setError(caught instanceof Error ? caught.message : 'Unable to calculate DEMO fare quote.');
      })
      .finally(() => {
        if (sequenceRef.current === requestId) {
          setLoading(false);
        }
      });
  }, [depsKey, nonce]);

  return {
    quote,
    loading,
    error,
    refresh: () => setNonce((n) => n + 1),
  };
}
