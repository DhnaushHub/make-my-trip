import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ViewMoreControl } from '../ViewMoreControl';

describe('ViewMoreControl', () => {
  it('hides controls when total cards are 10 or fewer', () => {
    const { container } = render(
      <ViewMoreControl
        total={10}
        visible={10}
        onViewMore={vi.fn()}
        onShowLess={vi.fn()}
        label="destinations"
      />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('shows View more button when more than 10 cards exist and triggers callback', () => {
    const onViewMore = vi.fn();
    render(
      <ViewMoreControl
        total={24}
        visible={10}
        onViewMore={onViewMore}
        onShowLess={vi.fn()}
        label="destinations"
      />,
    );

    expect(screen.getByText(/Showing 10 of 24 destinations/i)).toBeInTheDocument();
    const btn = screen.getByRole('button', { name: /View more \(10 more\)/i });
    fireEvent.click(btn);
    expect(onViewMore).toHaveBeenCalledWith(10);
    expect(screen.queryByRole('button', { name: /Show less/i })).not.toBeInTheDocument();
  });

  it('shows Show less when expanded past 10 cards', () => {
    const onShowLess = vi.fn();
    render(
      <ViewMoreControl
        total={15}
        visible={15}
        onViewMore={vi.fn()}
        onShowLess={onShowLess}
        label="flights"
      />,
    );

    expect(screen.getByText(/Showing 15 of 15 flights/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /View more/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Show less/i }));
    expect(onShowLess).toHaveBeenCalledTimes(1);
  });
});
