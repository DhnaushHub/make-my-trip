import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MultiModalSearchBar } from '../MultiModalSearchBar';

const detectLocationMock = vi.fn();

vi.mock('../../../context/BookingContext', () => ({
  useBooking: () => ({
    detectLocation: detectLocationMock,
    isLocating: false,
    geoLocation: null,
    notify: vi.fn(),
  }),
}));

describe('MultiModalSearchBar GPS alignment & behavior', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    detectLocationMock.mockResolvedValue({
      lat: 13.0827,
      lon: 80.2707,
      city: 'Chennai',
      country: 'India',
      displayLabel: 'Chennai (13.08, 80.27)',
      nearestAirportCode: 'MAA',
    });
  });

  it('renders Search and GPS buttons together in the aligned .search-form-actions row', () => {
    const { container } = render(
      <MemoryRouter>
        <MultiModalSearchBar initialTab="flights" />
      </MemoryRouter>
    );

    const actionsRow = container.querySelector('.search-form-actions');
    expect(actionsRow).toBeInTheDocument();
    expect(actionsRow?.querySelector('.search-submit-btn')).toHaveTextContent('Search flights');
    expect(actionsRow?.querySelector('.search-gps-btn')).toHaveTextContent('Use GPS');
  });

  it('updates Leaving from on transport tabs and Destination on hotels/restaurants tabs when GPS is clicked', async () => {
    render(
      <MemoryRouter>
        <MultiModalSearchBar initialTab="flights" />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /use gps/i }));
    await waitFor(() => {
      expect(screen.getByLabelText(/leaving from/i)).toHaveValue('Chennai');
    });

    fireEvent.click(screen.getByRole('tab', { name: /stays/i }));
    fireEvent.click(screen.getByRole('button', { name: /use gps/i }));
    await waitFor(() => {
      expect(screen.getByLabelText(/destination/i)).toHaveValue('Chennai');
    });
  });
});
