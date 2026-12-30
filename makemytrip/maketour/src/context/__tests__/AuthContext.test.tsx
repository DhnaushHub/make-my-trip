import '@testing-library/jest-dom/vitest';
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from '../AuthContext';

const mocks = vi.hoisted(() => ({
  checkBackendHealth: vi.fn(),
  ensureCsrfToken: vi.fn(),
  fetchCurrentProfile: vi.fn(),
  getCachedUser: vi.fn(),
  loginUser: vi.fn(),
  logoutUser: vi.fn(),
  signupUser: vi.fn(),
  updateUserProfile: vi.fn(),
}));

vi.mock('../../services/mock-api/apiClient', () => ({
  checkBackendHealth: mocks.checkBackendHealth,
  ensureCsrfToken: mocks.ensureCsrfToken,
}));

vi.mock('../../services/auth/authService', () => ({
  fetchCurrentProfile: mocks.fetchCurrentProfile,
  getCachedUser: mocks.getCachedUser,
  loginUser: mocks.loginUser,
  logoutUser: mocks.logoutUser,
  signupUser: mocks.signupUser,
  updateUserProfile: mocks.updateUserProfile,
}));

function BackendStatus() {
  const { backendOnline } = useAuth();
  return <span>{backendOnline ? 'online' : 'offline'}</span>;
}

describe('AuthProvider backend status', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    mocks.checkBackendHealth.mockResolvedValueOnce(false).mockResolvedValue(true);
    mocks.ensureCsrfToken.mockResolvedValue('csrf-token');
    mocks.fetchCurrentProfile.mockResolvedValue(null);
    mocks.getCachedUser.mockReturnValue(null);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('rechecks health and clears the offline status after the backend recovers', async () => {
    render(
      <AuthProvider>
        <BackendStatus />
      </AuthProvider>
    );

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByText('offline')).toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });

    expect(screen.getByText('online')).toBeInTheDocument();
    expect(mocks.checkBackendHealth).toHaveBeenCalledTimes(2);
    expect(mocks.fetchCurrentProfile).toHaveBeenCalledOnce();
  });
});
