import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act, fireEvent } from '@testing-library/react';
import { NetworkStatusIndicator } from '../NetworkStatusIndicator';
import { useLoadingStore } from '../../../store/useLoadingStore';

const notifyMock = vi.fn();

vi.mock('../../../context/BookingContext', () => ({
  useBooking: () => ({ notify: notifyMock }),
}));

vi.mock('../../../services/mock-api/apiClient', () => ({
  checkBackendHealth: vi.fn().mockResolvedValue(true),
  resetCircuitBreaker: vi.fn(),
}));

describe('NetworkStatusIndicator (NetBot)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    notifyMock.mockClear();
    useLoadingStore.getState().clearAll();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders NetBot launcher without any credit references', () => {
    render(<NetworkStatusIndicator />);
    const launcher = screen.getByRole('button', { name: /open netbot network status/i });
    expect(launcher).toBeInTheDocument();
    expect(launcher.textContent).not.toMatch(/credit|40|\bcr\b/i);
  });

  it('shows disconnected card, completes recovery even with active lastError, and shows success notification without credits', async () => {
    useLoadingStore.getState().setLastError('Network request failed');
    render(<NetworkStatusIndicator />);

    expect(screen.getByText(/Disconnected/i)).toBeInTheDocument();
    expect(screen.queryByText(/credit/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/\+40/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /reconnect/i }));
    expect(screen.getByText(/NetBot Repairing/i)).toBeInTheDocument();

    // Advance past t1 (clears lastError — must NOT cancel t2/t3!), t2, and t3
    await act(async () => {
      vi.advanceTimersByTime(2000);
    });

    expect(screen.getByText(/Connection restored successfully/i)).toBeInTheDocument();
    expect(notifyMock).toHaveBeenCalledWith('Network connection restored successfully.', 'success');
    expect(screen.queryByText(/credit/i)).not.toBeInTheDocument();
  });

  it('opens disconnected notification on launcher click and dismisses cleanly', () => {
    render(<NetworkStatusIndicator />);
    fireEvent.click(screen.getByRole('button', { name: /open netbot network status/i }));
    expect(screen.getByText(/Connection dropped/i)).toBeInTheDocument();
    expect(notifyMock).toHaveBeenCalledWith(
      'Network disconnected — click Reconnect to restore.',
      'error',
    );

    fireEvent.click(screen.getByRole('button', { name: /dismiss network status/i }));
    expect(screen.queryByText(/Connection dropped/i)).not.toBeInTheDocument();
  });
});
