import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as apiClient from '../../mock-api/apiClient';
import { ApiRequestError } from '../../mock-api/apiClient';
import { resolveSearchFailure, searchBusesLive } from '../travelSearchService';

vi.mock('../googlePlaceSearch', () => ({
  resolvePlaceAndImage: vi.fn().mockResolvedValue(null),
}));
vi.mock('../travelPreferences', () => ({
  saveSearchHistoryItem: vi.fn(),
}));

describe('travel search fallback', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('returns route-specific demo results when the search backend is unreachable', async () => {
    vi.spyOn(apiClient, 'apiRequest').mockRejectedValue(new ApiRequestError('Network unavailable', 0));

    const result = await searchBusesLive('Thanjavur', 'Chennai', '2026-12-20');

    expect(result.status).toBe('RESULTS');
    expect(result.items).toHaveLength(30);
    expect(result.items.every((bus) => bus.source === 'Thanjavur' && bus.destination === 'Chennai')).toBe(true);
    expect(result.provider?.provider).toBe('LOCAL_DEMO');
  });

  it('does not mask authorization or validation failures with generated options', async () => {
    vi.spyOn(apiClient, 'apiRequest').mockRejectedValue(new ApiRequestError('Access denied', 403));

    await expect(searchBusesLive('Thanjavur', 'Chennai')).rejects.toThrow('Access denied');
  });

  it('reports throttling separately from a backend connection failure', () => {
    expect(resolveSearchFailure(new ApiRequestError('Too many requests', 429))).toEqual({
      status: 'RATE_LIMITED',
      message: 'Too many requests',
    });
  });
});
