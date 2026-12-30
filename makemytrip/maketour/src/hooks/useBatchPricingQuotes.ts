import { useEffect, useRef, useState } from 'react';
import { PricingQuoteResponse } from '../types/pricing';

interface BatchQuotesState {
  quotesById: Record<string, PricingQuoteResponse>;
  errorsById: Record<string, string>;
  loading: boolean;
  refresh: () => void;
}

/**
 * Fetches authoritative backend pricing quotes for a list of catalog items
 * whenever the list or pricing parameters change, discarding any stale
 * responses from superseded requests.
 */
export function useBatchPricingQuotes<T extends { id: string }>(
  items: T[],
  fetcher: (item: T) => Promise<PricingQuoteResponse>,
  depsKey: string
): BatchQuotesState {
  const [quotesById, setQuotesById] = useState<Record<string, PricingQuoteResponse>>({});
  const [errorsById, setErrorsById] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [nonce, setNonce] = useState(0);
  const seqRef = useRef(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const itemIdsKey = items.map((item) => item.id).join(',');

  useEffect(() => {
    const currentItems = itemsRef.current;
    const seq = ++seqRef.current;

    // Immediately clear stale quotes whenever inputs or result list change.
    setQuotesById({});
    setErrorsById({});

    if (currentItems.length === 0 || !depsKey) {
      setLoading(false);
      return;
    }

    setLoading(true);
    Promise.allSettled(
      currentItems.map(async (item) => ({
        id: item.id,
        quote: await fetcherRef.current(item),
      }))
    ).then((results) => {
      if (seqRef.current !== seq) return;
      const nextQuotes: Record<string, PricingQuoteResponse> = {};
      const nextErrors: Record<string, string> = {};
      results.forEach((result, index) => {
        const id = currentItems[index]?.id;
        if (!id) return;
        if (result.status === 'fulfilled') {
          nextQuotes[id] = result.value.quote;
        } else {
          nextErrors[id] =
            result.reason instanceof Error ? result.reason.message : 'Unable to fetch DEMO quote.';
        }
      });
      setQuotesById(nextQuotes);
      setErrorsById(nextErrors);
      setLoading(false);
    });
  }, [itemIdsKey, depsKey, nonce]);

  return {
    quotesById,
    errorsById,
    loading,
    refresh: () => setNonce((n) => n + 1),
  };
}
