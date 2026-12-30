import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '../apiClient';

function jsonResponse(payload: unknown, status: number): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  } as Response;
}

describe('apiRequest errors', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows field-level validation details instead of the generic validation message', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn()
        .mockResolvedValueOnce(jsonResponse({ token: 'csrf-token' }, 200))
        .mockResolvedValueOnce(jsonResponse({
          error: 'Validation failed',
          fields: { orderId: 'must not be blank' },
        }, 400))
    );

    await expect(
      apiRequest('/api/payments/verify', {
        method: 'POST',
        body: JSON.stringify({ paymentId: 'payment-id' }),
      })
    ).rejects.toThrow('orderId: must not be blank');
  });

  it('coalesces identical concurrent POSTs and their CSRF initialization', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(jsonResponse({ token: 'csrf-token' }, 200))
      .mockResolvedValueOnce(jsonResponse({ quote: 'ok' }, 200));
    vi.stubGlobal('fetch', fetchMock);

    const options = {
      method: 'POST',
      body: JSON.stringify({ trainId: 'train-1' }),
      dedupeKey: 'POST:/api/pricing/trains/quote:train-1',
    };
    const results = await Promise.all([
      apiRequest('/api/pricing/trains/quote', options),
      apiRequest('/api/pricing/trains/quote', options),
    ]);

    expect(results).toEqual([{ quote: 'ok' }, { quote: 'ok' }]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
