import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, CreditCard, Lock, ShieldCheck, Wallet, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import { useAuth } from '../../context/AuthContext';
import { TicketSlotLoader } from '../loaders/TravelLoaders';
import { PricingSummaryCard } from '../pricing/PricingSummaryCard';
import { usePricingQuote } from '../../hooks/usePricingQuote';
import { useWallet, triggerWalletUpdate } from '../../hooks/useWallet';
import {
  fetchBusQuote,
  fetchCabQuote,
  fetchFlightQuote,
  fetchHotelQuote,
  fetchRestaurantQuote,
  fetchTrainQuote,
} from '../../services/pricing/pricingService';
import { PricingQuoteResponse } from '../../types/pricing';
import { Booking } from '../../types';
import { formatCurrency } from '../../utils/format';
import { apiRequest } from '../../services/mock-api/apiClient';

export const BookingDrawerModal: React.FC = () => {
  const { draftBooking, clearDraft, confirmBooking, completeDemoPayment, refreshBookings, notify } = useBooking();
  const { isAuthenticated, user } = useAuth();
  const { walletSummary } = useWallet();
  const navigate = useNavigate();

  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [promoCode, setPromoCode] = useState('');
  const [passengerName, setPassengerName] = useState('');
  const [occasion, setOccasion] = useState('');
  const [specialRequest, setSpecialRequest] = useState('');
  const [processing, setProcessing] = useState(false);
  const [paying, setPaying] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'DEMO_SANDBOX' | 'WALLET'>('DEMO_SANDBOX');

  useEffect(() => {
    setSelectedSlot(draftBooking?.seatOrRoom || '');
    setPromoCode(draftBooking?.promoCode || '');
    setPassengerName(user?.name || '');
    setOccasion(draftBooking?.occasion || '');
    setSpecialRequest(draftBooking?.specialRequest || '');
    setProcessing(false);
    setPaying(false);
    setPaymentError('');
    setCreatedBooking(null);
  }, [draftBooking?.referenceId, draftBooking?.bookingType, draftBooking?.seatOrRoom, user?.name]);

  const quoteDepsKey = useMemo(() => {
    if (!draftBooking) return '';
    return JSON.stringify({
      type: draftBooking.bookingType,
      ref: draftBooking.referenceId,
      pax: draftBooking.passengers,
      adults: draftBooking.adults,
      children: draftBooking.children,
      infants: draftBooking.infants,
      rooms: draftBooking.rooms,
      travelClass: draftBooking.travelClass,
      seats: draftBooking.selectedSeats,
      extras: draftBooking.selectedExtras,
      travelDate: draftBooking.travelDate,
      checkOutDate: draftBooking.checkOutDate,
      resTime: draftBooking.reservationTime,
      origin: draftBooking.origin,
      destination: draftBooking.destination,
    });
  }, [draftBooking]);

  const quoteFetcher = useMemo<(() => Promise<PricingQuoteResponse>) | null>(() => {
    if (!draftBooking) return null;
    switch (draftBooking.bookingType) {
      case 'FLIGHT':
        return () =>
          fetchFlightQuote({
            flightId: draftBooking.referenceId,
            adults: draftBooking.adults ?? draftBooking.passengers,
            children: draftBooking.children ?? 0,
            infants: draftBooking.infants ?? 0,
            passengers: draftBooking.passengers,
            travelClass: draftBooking.travelClass,
          });
      case 'TRAIN':
        return () =>
          fetchTrainQuote({
            trainId: draftBooking.referenceId,
            travelClass: draftBooking.travelClass,
            passengerCount: draftBooking.passengers,
          });
      case 'BUS':
        return () =>
          fetchBusQuote({
            busId: draftBooking.referenceId,
            seatCount: draftBooking.passengers,
            selectedSeats: draftBooking.selectedSeats,
            busType: draftBooking.travelClass,
          });
      case 'CAB':
        return () =>
          fetchCabQuote({
            cabId: draftBooking.referenceId,
            pickupLocation: draftBooking.origin,
            dropLocation: draftBooking.destination,
            vehicleCategory: draftBooking.travelClass,
            passengers: draftBooking.passengers,
          });
      case 'HOTEL':
        return () =>
          fetchHotelQuote({
            hotelId: draftBooking.referenceId,
            roomType: draftBooking.roomTypeName || draftBooking.travelClass,
            checkInDate: draftBooking.travelDate,
            checkOutDate: draftBooking.checkOutDate || draftBooking.travelDate,
            rooms: draftBooking.rooms ?? 1,
            adults: draftBooking.adults ?? draftBooking.passengers,
            children: draftBooking.children ?? 0,
            selectedExtras: draftBooking.selectedExtras,
          });
      case 'RESTAURANT':
        return () =>
          fetchRestaurantQuote({
            restaurantId: draftBooking.referenceId,
            reservationDate: draftBooking.travelDate,
            reservationTime: draftBooking.reservationTime || '19:30',
            guests: draftBooking.passengers,
          });
      default:
        return null;
    }
  }, [draftBooking]);

  const {
    quote,
    loading: quoteLoading,
    error: quoteError,
    refresh: refreshQuote,
  } = usePricingQuote(quoteFetcher, quoteDepsKey);

  if (!draftBooking) return null;

  const activeSlot = selectedSlot || draftBooking.seatOrRoom || '';

  const handleConfirm = async () => {
    if (!isAuthenticated) {
      notify('Please sign in first to submit a booking request.', 'error');
      clearDraft();
      navigate('/auth/login');
      return;
    }

    setProcessing(true);
    setPaymentError('');
    try {
      const created = await confirmBooking(activeSlot, promoCode, passengerName, {
        occasion,
        specialRequest,
        reservationTime: draftBooking.reservationTime,
        tableNumber: draftBooking.tableNumber,
      });
      setCreatedBooking(created);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Booking failed.', 'error');
    } finally {
      setProcessing(false);
    }
  };

  const handleSandboxPayment = async (simulateFailure = false) => {
    if (!createdBooking) return;
    setPaying(true);
    setPaymentError('');
    try {
      if (paymentMethod === 'WALLET') {
        // Pay with wallet
        const amountInPaise = Math.round(createdBooking.price * 100);
        const idempotencyKey = `WALLET-PAY-${createdBooking.id}-${Date.now()}`;
        
        await apiRequest('/api/payments/demo/charge', {
          method: 'POST',
          body: JSON.stringify({
            bookingId: createdBooking.id,
            amountInPaise,
            idempotencyKey,
          }),
        });
        
        const paidBooking = await completeDemoPayment(createdBooking.id, simulateFailure);
        setCreatedBooking(paidBooking);
        // Trigger wallet update to refresh navbar
        triggerWalletUpdate();
        notify('Payment successful using Demo Wallet!', 'success');
      } else {
        // Pay with demo sandbox
        const paidBooking = await completeDemoPayment(createdBooking.id, simulateFailure);
        setCreatedBooking(paidBooking);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Payment verification failed.';
      setPaymentError(msg);
      await refreshBookings().catch(() => undefined);
    } finally {
      setPaying(false);
    }
  };

  const closeAndOpen = (targetPath: string) => {
    setCreatedBooking(null);
    clearDraft();
    navigate(targetPath);
  };

  const isConfirmed = createdBooking?.status === 'CONFIRMED' || createdBooking?.status === 'DEMO_CONFIRMED';
  const awaitingPayment = Boolean(createdBooking && !isConfirmed);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Booking checkout modal"
      onClick={(e) => {
        if (e.target === e.currentTarget && !processing && !paying) clearDraft();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 88,
        display: 'grid',
        placeItems: 'center',
        padding: '18px',
        background: 'rgba(8, 12, 18, 0.72)',
        backdropFilter: 'blur(12px)',
      }}
    >
      <div
        className="glass-panel animate-rise"
        style={{
          width: 'min(650px, 100%)',
          maxHeight: '90svh',
          overflowY: 'auto',
          padding: '26px',
          background: 'var(--night)',
          display: 'grid',
          gap: '18px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
          <div>
            <span className="pill-badge">
              <span className="pill-dot live" /> {draftBooking.bookingType} CHECKOUT · SAMPLE / DEMO
            </span>
            <h2 style={{ margin: '10px 0 4px', fontFamily: 'var(--serif)', fontSize: '25px', color: 'var(--cloud)' }}>
              {draftBooking.title}
            </h2>
            <p className="muted" style={{ margin: 0, fontSize: '13.5px' }}>
              {draftBooking.subtitle} · {draftBooking.travelDate}
              {draftBooking.checkOutDate ? ` to ${draftBooking.checkOutDate}` : ''}
              {draftBooking.reservationTime ? ` · ${draftBooking.reservationTime}` : ''}
              {' · '}{draftBooking.passengers} {draftBooking.bookingType === 'RESTAURANT' ? 'guest(s)' : 'traveller(s)'}
            </p>
          </div>
          <button type="button" className="icon-button" onClick={clearDraft} disabled={processing || paying} aria-label="Close booking dialog">
            <X size={16} />
          </button>
        </div>

        {processing || paying ? (
          <TicketSlotLoader
            kind={draftBooking.bookingType}
            label={paying ? 'Verifying payment in DEMO sandbox...' : 'Reserving inventory & computing server fare...'}
          />
        ) : createdBooking ? (
          <div style={{ display: 'grid', gap: '14px', padding: '8px 0' }}>
            {awaitingPayment ? (
              <div style={{ display: 'grid', gap: '14px', padding: '18px', borderRadius: '18px', border: '1px solid var(--line)', background: 'var(--surface-soft)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <span className="status-badge status-badge--pending">Pending Payment Verification</span>
                  <strong style={{ fontSize: '22px', color: 'var(--accent-text)' }}>
                    {formatCurrency(createdBooking.price)}
                  </strong>
                </div>
                <h3 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '22px', color: 'var(--cloud)' }}>
                  Demo Payment Sandbox ({createdBooking.bookingReference})
                </h3>
                <p className="muted" style={{ margin: 0, fontSize: '13.5px' }}>
                  Your reservation hold has been created and seats/rooms are reserved in demo inventory. Complete verification below (DEMO sandbox — no real charge).
                </p>

                {/* Payment Method Selection */}
                <div style={{ display: 'grid', gap: '8px', padding: '12px', background: 'var(--glass)', borderRadius: '12px' }}>
                  <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--cloud)' }}>Select Payment Method</label>
                  <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', padding: '8px 12px', border: `1px solid ${paymentMethod === 'DEMO_SANDBOX' ? 'var(--accent-text)' : 'var(--line)'}`, borderRadius: '8px', background: paymentMethod === 'DEMO_SANDBOX' ? 'var(--accent-soft)' : 'transparent' }}>
                      <input type="radio" name="paymentMethod" value="DEMO_SANDBOX" checked={paymentMethod === 'DEMO_SANDBOX'} onChange={() => setPaymentMethod('DEMO_SANDBOX')} />
                      <ShieldCheck size={16} /> Demo Sandbox
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', padding: '8px 12px', border: `1px solid ${paymentMethod === 'WALLET' ? 'var(--accent-text)' : 'var(--line)'}`, borderRadius: '8px', background: paymentMethod === 'WALLET' ? 'var(--accent-soft)' : 'transparent' }}>
                      <input type="radio" name="paymentMethod" value="WALLET" checked={paymentMethod === 'WALLET'} onChange={() => setPaymentMethod('WALLET')} disabled={!walletSummary || walletSummary.balanceInRupees < createdBooking.price} />
                      <Wallet size={16} /> Demo Wallet
                      {walletSummary && (
                        <span style={{ fontSize: '12px', color: 'var(--silver)' }}>
                          (₹{walletSummary.balanceInRupees.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
                        </span>
                      )}
                    </label>
                  </div>
                  {paymentMethod === 'WALLET' && (!walletSummary || walletSummary.balanceInRupees < createdBooking.price) && (
                    <div style={{ fontSize: '12px', color: 'var(--danger-text)', marginTop: '4px' }}>
                      Insufficient wallet balance. Please claim bonus or use Demo Sandbox.
                    </div>
                  )}
                </div>

                {paymentError && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 12px', borderRadius: '10px', background: 'var(--danger-soft)', color: 'var(--danger-text)', fontSize: '13px' }}>
                    <AlertTriangle size={16} />
                    <span>{paymentError} You can retry verification or view this booking in My Bookings.</span>
                  </div>
                )}

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                  <button type="button" className="button button-coral" onClick={() => void handleSandboxPayment(false)} disabled={paymentMethod === 'WALLET' && (!walletSummary || walletSummary.balanceInRupees < createdBooking.price)}>
                    {paymentMethod === 'WALLET' ? <Wallet size={16} /> : <ShieldCheck size={16} /> } {paymentMethod === 'WALLET' ? 'Pay with Demo Wallet' : 'Verify & Pay (DEMO Sandbox)'}
                  </button>
                  {paymentMethod === 'DEMO_SANDBOX' && (
                    <button type="button" className="button button-quiet" onClick={() => void handleSandboxPayment(true)}>
                      <CreditCard size={15} /> Simulate Failure
                    </button>
                  )}
                  <button type="button" className="button button-quiet" onClick={() => closeAndOpen(`/bookings/${createdBooking.id}`)}>
                    Pay Later in My Bookings
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '12px', textAlign: 'center', padding: '12px 0' }}>
                <CheckCircle2 size={46} color="var(--mint-text)" style={{ marginInline: 'auto' }} />
                <h3 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '24px', color: 'var(--cloud)' }}>
                  Demo Booking Confirmed!
                </h3>
                <p className="muted" style={{ margin: 0, fontSize: '14px' }}>
                  Reference: <strong>{createdBooking.bookingReference}</strong>
                  {createdBooking.pnrDemo ? ` · PNR: ${createdBooking.pnrDemo}` : ''}
                  {activeSlot ? ` · ${activeSlot}` : ''}
                </p>
                <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap', marginTop: '4px' }}>
                  <button type="button" className="button button-coral" onClick={() => closeAndOpen(`/bookings/${createdBooking.id}`)}>
                    View Receipt &amp; Details
                  </button>
                  <button type="button" className="button button-quiet" onClick={() => closeAndOpen('/bookings')}>
                    All Bookings
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
              <div className="field">
                <label htmlFor="bk-guest">Lead passenger / guest name</label>
                <input
                  id="bk-guest"
                  value={passengerName}
                  onChange={(e) => setPassengerName(e.target.value)}
                  placeholder="Full traveler name"
                />
              </div>

              {draftBooking.bookingType === 'RESTAURANT' ? (
                <div className="field">
                  <label htmlFor="bk-occasion">Occasion (optional)</label>
                  <select id="bk-occasion" value={occasion} onChange={(e) => setOccasion(e.target.value)}>
                    <option value="">Casual Dining</option>
                    <option value="Family Dinner">Family Dinner</option>
                    <option value="Birthday">Birthday</option>
                    <option value="Anniversary">Anniversary</option>
                    <option value="Business">Business</option>
                  </select>
                </div>
              ) : (
                <div className="field">
                  <label htmlFor="bk-slot">
                    {draftBooking.bookingType === 'HOTEL' ? 'Room note / preference' : 'Selected seats / slot'}
                  </label>
                  <input
                    id="bk-slot"
                    value={selectedSlot}
                    onChange={(event) => setSelectedSlot(event.target.value)}
                    maxLength={100}
                    placeholder={draftBooking.seatOrRoom || 'Window / quiet room preference'}
                  />
                </div>
              )}
            </div>

            {draftBooking.bookingType === 'RESTAURANT' ? (
              <div className="field">
                <label htmlFor="bk-special">Dietary or seating request</label>
                <input
                  id="bk-special"
                  value={specialRequest}
                  onChange={(e) => setSpecialRequest(e.target.value)}
                  placeholder="Window table, high chair, vegetarian options..."
                />
              </div>
            ) : (
              <div className="field">
                <label htmlFor="bk-promo">Promo code (validated on server)</label>
                <input
                  id="bk-promo"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  placeholder="Optional promo code"
                />
              </div>
            )}

            <PricingSummaryCard
              quote={quote}
              loading={quoteLoading}
              error={quoteError}
              onRetry={refreshQuote}
              compact
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
              <button type="button" className="button button-quiet" onClick={clearDraft}>
                Close
              </button>
              <button
                type="button"
                className="button button-coral"
                onClick={handleConfirm}
                disabled={processing || quoteLoading || Boolean(quoteError)}
              >
                {!isAuthenticated && <Lock size={15} />}
                {isAuthenticated
                  ? draftBooking.bookingType === 'RESTAURANT'
                    ? 'Confirm Table Reservation'
                    : 'Proceed to Demo Payment'
                  : 'Sign in to Book'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
