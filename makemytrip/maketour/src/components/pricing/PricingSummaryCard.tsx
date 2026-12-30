import React from 'react';
import { AlertCircle, Calculator, Info, Loader2, RefreshCw } from 'lucide-react';
import { PricingQuoteResponse } from '../../types/pricing';
import { formatCurrency } from '../../utils/format';
import './PricingSummaryCard.css';

export interface PricingSummaryMeta {
  travelDates?: string;
  selectedOptionLabel?: string;
  quantityLabel?: string;
}

interface PricingSummaryCardProps {
  quote: PricingQuoteResponse | null;
  loading?: boolean;
  error?: string | null;
  meta?: PricingSummaryMeta;
  compact?: boolean;
  onRetry?: () => void;
}

function readDetail(details: Record<string, unknown>, key: string): string | null {
  const value = details?.[key];
  if (value === null || value === undefined || value === '') return null;
  if (Array.isArray(value)) return value.length > 0 ? value.join(', ') : null;
  return String(value);
}

export const PricingSummaryCard: React.FC<PricingSummaryCardProps> = ({
  quote,
  loading = false,
  error = null,
  meta,
  compact = false,
  onRetry,
}) => {
  if (loading) {
    return (
      <div className="pricing-summary-state" role="status" aria-live="polite">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
          <Loader2 size={16} className="spin" />
          Calculating authoritative SAMPLE/DEMO fare from database...
        </span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="pricing-summary-state error" role="alert">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
          <AlertCircle size={16} color="var(--coral)" />
          <span>{error}</span>
        </span>
        {onRetry && (
          <button
            type="button"
            className="button button-quiet"
            onClick={onRetry}
            style={{ minHeight: '34px', padding: '0 12px', fontSize: '12px' }}
          >
            <RefreshCw size={13} /> Retry
          </button>
        )}
      </div>
    );
  }

  if (!quote) {
    return null;
  }

  const details = quote.details || {};
  const classOrRoom =
    meta?.selectedOptionLabel ||
    readDetail(details, 'travelClass') ||
    readDetail(details, 'roomType') ||
    readDetail(details, 'busType') ||
    readDetail(details, 'vehicleCategory');

  const derivedQuantity =
    meta?.quantityLabel ||
    (quote.serviceType === 'HOTEL' && details.nights != null && details.rooms != null
      ? `${details.nights} night(s) · ${details.rooms} room(s) · ${details.totalGuests ?? ''} guest(s)`
      : quote.serviceType === 'BUS' && details.seatCount != null
      ? `${details.seatCount} seat(s)${readDetail(details, 'selectedSeats') ? ` (${readDetail(details, 'selectedSeats')})` : ''}`
      : quote.serviceType === 'RESTAURANT' && details.guests != null
      ? `${details.guests} guest(s)`
      : details.passengerCount != null
      ? `${details.passengerCount} passenger(s)`
      : details.passengers != null
      ? `${details.passengers} passenger(s) (per-vehicle fare)`
      : null);

  const derivedDates =
    meta?.travelDates ||
    (details.checkInDate && details.checkOutDate
      ? `${details.checkInDate} → ${details.checkOutDate}`
      : readDetail(details, 'scheduledDate') ||
        (details.reservationDate
          ? `${details.reservationDate}${details.reservationTime ? ` at ${details.reservationTime}` : ''}`
          : null));

  const distanceNote = readDetail(details, 'distanceNote');
  const estimatedDuration = readDetail(details, 'estimatedDurationMinutes');

  return (
    <section
      className={`pricing-summary-card${compact ? ' compact' : ''}`}
      aria-label="Pricing summary"
    >
      <div className="pricing-summary-header">
        <div>
          <span className="pricing-demo-tag">
            <Calculator size={12} /> {quote.demoBadge || 'SAMPLE / DEMO'} · {quote.currency}
          </span>
          <h3 className="pricing-summary-title">{quote.serviceTitle}</h3>
        </div>
        <span className="pricing-summary-row-sub">
          Status: {quote.pricingStatus}
        </span>
      </div>

      <div className="pricing-summary-meta">
        {classOrRoom && <span>Selection: <strong>{classOrRoom}</strong></span>}
        {derivedQuantity && <span>Units: <strong>{derivedQuantity}</strong></span>}
        {derivedDates && <span>Dates: <strong>{derivedDates}</strong></span>}
        {estimatedDuration && <span>Est. duration: <strong>{estimatedDuration} min</strong></span>}
      </div>

      {quote.passengerBreakdown && quote.passengerBreakdown.length > 0 && (
        <div className="pricing-summary-sublist" aria-label="Passenger breakdown">
          <strong style={{ fontSize: '12px', color: 'var(--silver)' }}>Passenger-wise fare</strong>
          {quote.passengerBreakdown.map((line) => (
            <div key={line.passengerType} className="pricing-summary-row">
              <div className="pricing-summary-row-label">
                <span>
                  {line.passengerType} × {line.count} ({formatCurrency(line.unitFare)} each)
                </span>
                <span className="pricing-summary-row-sub">{line.note}</span>
              </div>
              <span className="pricing-summary-row-amount">{formatCurrency(line.subtotal)}</span>
            </div>
          ))}
        </div>
      )}

      {!quote.chargeApplicable ? (
        <div className="pricing-summary-rows">
          <div className="pricing-summary-row">
            <div className="pricing-summary-row-label">
              <span>Reservation charge</span>
              <span className="pricing-summary-row-sub">
                Table reservations do not include a food bill or advance fee unless configured in database.
              </span>
            </div>
            <span className="pricing-summary-row-amount">Not Applicable</span>
          </div>
          <div className="pricing-summary-total">
            <div>
              <strong>Reservation Summary (DEMO)</strong>
              <div className="pricing-summary-row-sub">No payment required</div>
            </div>
            <span className="pricing-summary-total-amount" style={{ fontSize: '18px' }}>
              Not Applicable
            </span>
          </div>
        </div>
      ) : (
        <div className="pricing-summary-rows">
          {quote.chargeBreakdown.map((item) => (
            <div key={item.code} className="pricing-summary-row">
              <div className="pricing-summary-row-label">
                <span>{item.label}</span>
                <span className="pricing-summary-row-sub">
                  {item.category} · {item.demoLabel}
                </span>
              </div>
              <span className="pricing-summary-row-amount">{formatCurrency(item.amount)}</span>
            </div>
          ))}

          {quote.taxesTotal > 0 && (
            <div className="pricing-summary-row">
              <span className="pricing-summary-row-sub">Total DEMO taxes</span>
              <span className="pricing-summary-row-amount">{formatCurrency(quote.taxesTotal)}</span>
            </div>
          )}

          {quote.chargesTotal > 0 && (
            <div className="pricing-summary-row">
              <span className="pricing-summary-row-sub">Total DEMO service charges</span>
              <span className="pricing-summary-row-amount">{formatCurrency(quote.chargesTotal)}</span>
            </div>
          )}

          {quote.extrasTotal > 0 && (
            <div className="pricing-summary-row">
              <span className="pricing-summary-row-sub">Selected extras / waiting</span>
              <span className="pricing-summary-row-amount">{formatCurrency(quote.extrasTotal)}</span>
            </div>
          )}

          <div className="pricing-summary-total">
            <div>
              <strong>Final Payable DEMO Amount</strong>
              <div className="pricing-summary-row-sub">
                {quote.estimate ? 'SAMPLE/DEMO estimate · authoritative server calculation' : 'Authoritative server calculation'}
              </div>
            </div>
            <span className="pricing-summary-total-amount">
              {quote.finalAmount != null ? formatCurrency(quote.finalAmount) : 'N/A'}
            </span>
          </div>
        </div>
      )}

      {distanceNote && (
        <p className="pricing-summary-note" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Info size={14} color="var(--amber-text)" />
          <span>{distanceNote}</span>
        </p>
      )}

      {!compact && quote.calculationFormula && (
        <div className="pricing-summary-formula">
          <strong>Formula:</strong> {quote.calculationFormula}
        </div>
      )}

      <p className="pricing-summary-note">{quote.disclaimer}</p>
    </section>
  );
};
