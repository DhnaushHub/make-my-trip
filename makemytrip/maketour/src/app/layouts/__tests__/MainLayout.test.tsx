import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AppProviders } from '../../providers/AppProviders';
import { MainLayout } from '../MainLayout';
import { useBookingStore } from '../../../store/useBookingStore';

vi.mock('../../../components/three/canvas/WorldCanvas', () => ({
  WorldCanvas: () => <div data-testid="world-canvas" />,
}));

vi.mock('../../../services/mock-api/apiClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../services/mock-api/apiClient')>();
  return {
    ...actual,
    checkBackendHealth: vi.fn().mockResolvedValue(false),
    ensureCsrfToken: vi.fn().mockResolvedValue(null),
  };
});

vi.mock('../../../services/auth/authService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../services/auth/authService')>();
  return {
    ...actual,
    getCachedUser: vi.fn().mockReturnValue(null),
    setCachedUser: vi.fn(),
    checkBackendHealth: vi.fn().mockResolvedValue(false),
    fetchCurrentProfile: vi.fn().mockResolvedValue(null),
    loginUser: vi.fn(),
    signupUser: vi.fn(),
    logoutUser: vi.fn(),
    updateUserProfile: vi.fn(),
  };
});

vi.mock('../../../services/booking/bookingService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../services/booking/bookingService')>();
  return {
    ...actual,
    fetchUserBookings: vi.fn().mockResolvedValue([]),
    fetchNotifications: vi.fn().mockResolvedValue([]),
    createBookingRequest: vi.fn(),
    initiatePayment: vi.fn(),
    verifyPayment: vi.fn(),
    cancelBookingWithReason: vi.fn(),
    markNotificationRead: vi.fn().mockResolvedValue([]),
    markAllNotificationsRead: vi.fn().mockResolvedValue([]),
  };
});

vi.mock('../../../services/pricing/pricingService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../services/pricing/pricingService')>();
  return {
    ...actual,
    fetchFlightQuote: vi.fn().mockResolvedValue({
      bookingType: 'FLIGHT',
      currency: 'INR',
      baseAmount: 4500,
      taxesTotal: 540,
      chargesTotal: 150,
      discountTotal: 0,
      finalAmount: 5190,
      taxes: [],
      charges: [],
      discounts: [],
      lineItems: [],
      disclaimer: 'DEMO estimate',
    }),
  };
});

describe('MainLayout & Footer Scroll Architecture', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn();
    if (!window.matchMedia) {
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: vi.fn().mockImplementation((query: string) => ({
          matches: false,
          media: query,
          onchange: null,
          addListener: vi.fn(),
          removeListener: vi.fn(),
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
          dispatchEvent: vi.fn(),
        })),
      });
    }
    useBookingStore.setState({ draftBooking: null, bookings: [] });
  });

  it('renders footer in natural document flow without fixed layout trapping scroll', async () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/']}>
        <AppProviders>
          <Routes>
            <Route element={<MainLayout />}>
              <Route path="/" element={<div style={{ height: '1800px' }}>Tall Home Content</div>} />
            </Route>
          </Routes>
        </AppProviders>
      </MemoryRouter>
    );

    const rootShell = container.firstElementChild as HTMLElement;
    const main = container.querySelector('main#main') as HTMLElement;
    const footer = container.querySelector('footer.app-footer') as HTMLElement;

    await waitFor(() => {
      expect(footer).toBeInTheDocument();
    });
    expect(rootShell.style.height).toBe('');
    expect(rootShell.style.minHeight).toBe('100svh');
    expect(main.style.overflowY).not.toBe('auto');
    expect(main.style.flex).toContain('1');
    expect(footer.style.position).toBe('relative');
    expect(main.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('scrolls smoothly to top when footer Back to top button is clicked', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppProviders>
          <Routes>
            <Route element={<MainLayout />}>
              <Route path="/" element={<div>Home</div>} />
            </Route>
          </Routes>
        </AppProviders>
      </MemoryRouter>
    );

    const backToTopBtn = await screen.findByRole('button', { name: /back to top/i });
    fireEvent.click(backToTopBtn);

    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });

  it('renders only a single BookingDrawerModal dialog when draftBooking is active', async () => {
    useBookingStore.setState({
      draftBooking: {
        bookingType: 'FLIGHT',
        referenceId: 'flt-1',
        title: 'IndiGo 6E-101',
        subtitle: 'Mumbai -> Goa',
        origin: 'Mumbai',
        destination: 'Goa',
        travelDate: '2026-12-26',
        passengers: 1,
        unitPrice: 4500,
      },
    });

    render(
      <MemoryRouter initialEntries={['/flights']}>
        <AppProviders>
          <Routes>
            <Route element={<MainLayout />}>
              <Route path="/flights" element={<div>Flights</div>} />
            </Route>
          </Routes>
        </AppProviders>
      </MemoryRouter>
    );

    const dialogs = await screen.findAllByRole('dialog', { name: /booking checkout modal/i });
    expect(dialogs).toHaveLength(1);
  });
});
