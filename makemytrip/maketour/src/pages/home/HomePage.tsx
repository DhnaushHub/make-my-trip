import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Copy, ExternalLink, MapPin, Sparkles, X } from 'lucide-react';
import { MultiModalSearchBar, SearchTabKey } from '../../components/forms/MultiModalSearchBar';
import { DestinationCard } from '../../components/cards/DestinationCard';
import { TravelSection } from '../../components/cards/TravelSection';
import { InteractiveGlobe3D } from '../../components/globe/InteractiveGlobe3D';
import { NearbyNativePlaces } from '../../components/map/NearbyNativePlaces';
import { ImagePlaceSuggester } from '../../components/forms/ImagePlaceSuggester';
import { RevealOnScroll } from '../../components/animations/RevealOnScroll';
import { Scroll3DFrame } from '../../components/animations/Scroll3DFrame';
import { MagneticButton } from '../../components/ui/MagneticButton';
import { SafeImage } from '../../components/ui/SafeImage';
import { useCardLimit, ViewMoreControl } from '../../components/ui/ViewMoreControl';
import { DESTINATIONS_DATA, HOLIDAY_PACKAGES } from '../../data/destinations';
import { OFFERS_DATA } from '../../data/offers';
import { DestinationPlace, ResolvedPlace } from '../../types';
import { useBooking } from '../../context/BookingContext';
import { useAuth } from '../../context/AuthContext';
import { useScrollSpy } from '../../hooks/useScrollSpy';
import { formatCurrency } from '../../utils/format';

const SECTION_IDS = ['home', 'search', 'journeys', 'nearby', 'destinations', 'image-ai', 'globe', 'offers', 'flights-section', 'trains-section', 'cabs-section', 'buses-section'];

const SERVICE_CARDS: Array<{ key: SearchTabKey; icon: string; title: string; subtitle: string; bg: string }> = [
  { key: 'flights', icon: '✈', title: 'Flights', subtitle: 'Find a new horizon.', bg: 'https://images.unsplash.com/photo-1569154941061-e231b4725ef1?auto=format&fit=crop&w=600&q=70' },
  { key: 'hotels', icon: '⌂', title: 'Stays', subtitle: 'Stay somewhere special.', bg: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=600&q=70' },
  { key: 'trains', icon: '↗', title: 'Rail', subtitle: 'Let the long way linger.', bg: 'https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&w=600&q=70' },
  { key: 'buses', icon: '▰', title: 'Road', subtitle: 'Take the scenic route.', bg: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=600&q=70' },
  { key: 'cabs', icon: '⌖', title: 'Cabs', subtitle: 'Move at your own pace.', bg: 'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&w=600&q=70' },
  { key: 'restaurants', icon: '✦', title: 'Dining', subtitle: 'Reserve a table nearby.', bg: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=600&q=70' },
  { key: 'holidays', icon: '✧', title: 'Escapes', subtitle: 'Let us dream it up.', bg: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=600&q=70' },
];

export const HomePage: React.FC = () => {
  useScrollSpy(SECTION_IDS);
  const navigate = useNavigate();
  const { notify, startBooking } = useBooking();
  const { user, isAuthenticated } = useAuth();

  const [filter, setFilter] = useState<'all' | 'coast' | 'culture' | 'nature'>('all');
  const [destinationSearch, setDestinationSearch] = useState('');
  const [searchTab, setSearchTab] = useState<SearchTabKey>('flights');
  const [budget, setBudget] = useState(45000);
  const [people, setPeople] = useState(2);
  const [mood, setMood] = useState('Surprise me');
  const [plannerSuggestion, setPlannerSuggestion] = useState<string | null>(null);
  const [selectedPlaceModal, setSelectedPlaceModal] = useState<{
    place: DestinationPlace;
    resolved: ResolvedPlace | null;
  } | null>(null);
  const normalizedDestinationSearch = destinationSearch.trim().toLowerCase();
  const destLimit = useCardLimit(`${filter}|${normalizedDestinationSearch}`);
  const holidayLimit = useCardLimit('home-holidays');
  const offerLimit = useCardLimit('home-offers');

  const filteredDestinations = DESTINATIONS_DATA.filter((destination) => {
    const matchesCategory = filter === 'all' || destination.category === filter;
    const searchableText = [
      destination.name,
      destination.region,
      destination.category,
      destination.tag,
      destination.description,
    ]
      .join(' ')
      .toLowerCase();
    const matchesSearch =
      !normalizedDestinationSearch ||
      searchableText.includes(normalizedDestinationSearch) ||
      searchableText.replace(/[\s,.-]/g, '').includes(normalizedDestinationSearch.replace(/[\s,.-]/g, ''));

    return matchesCategory && matchesSearch;
  });

  const handlePlan = () => {
    const suggestion =
      mood === 'Surprise me'
        ? budget < 20000
          ? 'Goa'
          : budget < 50000
          ? 'Munnar'
          : 'Bali'
        : mood.includes('Ocean')
        ? 'Havelock Island'
        : mood.includes('City')
        ? 'Udaipur'
        : mood.includes('Mountains')
        ? 'Leh Ladakh'
        : 'Kyoto';
    setPlannerSuggestion(suggestion);
  };

  useEffect(() => {
    if (!selectedPlaceModal) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedPlaceModal(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedPlaceModal]);

  const handleCopyCode = async (code: string) => {
    let copied = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(code);
        copied = true;
      } else {
        const input = document.createElement('textarea');
        input.value = code;
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        copied = document.execCommand('copy');
        document.body.removeChild(input);
      }
    } catch {
      copied = false;
    }
    notify(
      copied
        ? `Offer code ${code} copied — apply at checkout for instant ₹ savings.`
        : `Use promo code ${code} at checkout for instant ₹ savings.`,
      'success'
    );
  };

  return (
    <div>
      {/* INTRO SECTION */}
      <section
        id="home"
        style={{
          position: 'relative',
          minHeight: 'min(600px, 85svh)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: 'clamp(48px, 8vw, 72px) 0 clamp(80px, 12vw, 110px)',
          overflow: 'hidden',
        }}
      >
        <div className="shell">
          <div style={{ maxWidth: 'min(760px, 100%)' }}>
            <div className="eyebrow" style={{ marginBottom: 'clamp(12px, 2vw, 20px)' }}>
              {isAuthenticated && user
                ? `Welcome back, ${user.name} · Your travel, your way`
                : 'A little further, a little finer'}
            </div>
            <h1 className="display-hero">
              The world,
              <br />
              <em>well travelled.</em>
            </h1>
            <p className="lead" style={{ margin: 'clamp(16px, 3vw, 22px) 0 clamp(20px, 3vw, 28px)' }}>
              Explore destinations through immersive visuals, live GPS nearby places, and travel
              options for flights, trains, stays, coaches, and cabs.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'clamp(8px, 2vw, 12px)' }}>
              <MagneticButton
                variant="coral"
                onClick={() => document.getElementById('search')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Find your escape <ArrowUpRight size={17} />
              </MagneticButton>
              <Link to="/flights" className="button button-quiet">
                Live Flights (₹)
              </Link>
              <Link to="/trains" className="button button-quiet">
                GPS Rail Hub
              </Link>
            </div>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 'clamp(12px, 3vw, 20px)',
                marginTop: 'clamp(20px, 4vw, 30px)',
                color: 'var(--silver)',
                fontSize: 'clamp(12px, 2vw, 14px)',
              }}
            >
              <span>✦ <strong>Immersive destination visuals</strong></span>
              <span>◎ Native GPS Nearby Filter</span>
              <span>₹ Transparent Rupee Fares</span>
            </div>
          </div>
        </div>
      </section>

      {/* FLOATING MULTI-MODAL SEARCH BAR */}
      <section id="search" className="shell" style={{ marginTop: '-58px', position: 'relative', zIndex: 5 }}>
        <MultiModalSearchBar initialTab={searchTab} onTabChange={setSearchTab} />
      </section>

      {/* TRAVEL SECTIONS - FLIGHTS, TRAINS, CABS, BUSES */}
      <Scroll3DFrame>
        <RevealOnScroll>
          <TravelSection
            id="flights-section"
            title="DOMESTIC FLIGHTS"
            subtitle="Sky High"
            description="Book domestic flights across India. Compare airlines, choose seats, and get real-time pricing from our database inventory."
            icon="✈️"
            linkTo="/flights"
            linkText="Search Flights"
            bgColor="linear-gradient(135deg, #1e3a5f 0%, #2d5a87 100%)"
          />
        </RevealOnScroll>
      </Scroll3DFrame>

      <Scroll3DFrame>
        <RevealOnScroll>
          <TravelSection
            id="trains-section"
            title="RAIL TRAVEL"
            subtitle="On Track"
            description="Explore train routes across India. Check availability, select berths, and review server-calculated fares for a comfortable journey."
            icon="🚂"
            linkTo="/trains"
            linkText="Find Trains"
            bgColor="linear-gradient(135deg, #2d4a3e 0%, #4a7c59 100%)"
          />
        </RevealOnScroll>
      </Scroll3DFrame>

      <Scroll3DFrame>
        <RevealOnScroll>
          <TravelSection
            id="cabs-section"
            title="CAB SERVICES"
            subtitle="Door to Door"
            description="Book cabs for intercity or local travel. Choose your vehicle type, set pickup locations, and get transparent pricing."
            icon="🚕"
            linkTo="/cabs"
            linkText="Book a Cab"
            bgColor="linear-gradient(135deg, #5a3d2d 0%, #8b5a3b 100%)"
          />
        </RevealOnScroll>
      </Scroll3DFrame>

      <Scroll3DFrame>
        <RevealOnScroll>
          <TravelSection
            id="buses-section"
            title="INTERCITY ROAD TRAVEL"
            subtitle="Go places. Ride comfortably."
            description="Compare buses, choose seats from database inventory, and review server-calculated SAMPLE/DEMO fares in one place."
            icon="🚌"
            linkTo="/buses"
            linkText="Find Buses"
            bgColor="linear-gradient(135deg, #3d3d5a 0%, #5a5a8b 100%)"
          />
        </RevealOnScroll>
      </Scroll3DFrame>

      {/* UNIQUE PHOTO-BACKED SERVICE CARDS */}
      <section id="journeys" className="section shell">
        <Scroll3DFrame>
          <RevealOnScroll>
            <div className="section-heading">
              <div>
                <div className="eyebrow">One world, many ways</div>
                <h2 className="display">Choose your kind<br />of getting there.</h2>
              </div>
              <p>Every mode has a distinct travel backdrop and interactive visual depth.</p>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 145px), 1fr))',
                gap: 'clamp(10px, 2vw, 14px)',
              }}
            >
              {SERVICE_CARDS.map((card) => (
                <Link
                  key={card.key}
                  to={`/${card.key}`}
                  className="unique-ticket-card"
                  style={{
                    minHeight: 'clamp(180px, 25vw, 210px)',
                    padding: 'clamp(16px, 3vw, 20px)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    isolation: 'isolate',
                  }}
                >
                  <div
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      zIndex: -2,
                      backgroundImage: `url("${card.bg}")`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                      opacity: 0.34,
                    }}
                  />
                  <div
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      zIndex: -1,
                      background: 'linear-gradient(180deg, rgba(15,20,26,0.35), rgba(15,20,26,0.92))',
                    }}
                  />
                  <span
                    style={{
                      display: 'grid',
                      width: 'clamp(38px, 6vw, 44px)',
                      height: 'clamp(38px, 6vw, 44px)',
                      placeItems: 'center',
                      borderRadius: 'clamp(10px, 2vw, 14px)',
                      border: '1px solid rgba(244,78,43,0.45)',
                      background: 'rgba(15,20,26,0.68)',
                      color: 'var(--coral)',
                      fontSize: 'clamp(16px, 3vw, 20px)',
                    }}
                  >
                    {card.icon}
                  </span>
                  <div>
                    <h3 style={{ margin: '0 0 4px', fontFamily: 'var(--serif)', fontSize: 'clamp(16px, 3vw, 19px)', color: '#f5f9fc' }}>{card.title}</h3>
                    <p style={{ margin: 0, fontSize: 'clamp(11px, 2vw, 13px)', color: 'rgba(245,249,252,0.82)' }}>{card.subtitle}</p>
                  </div>
                </Link>
              ))}
            </div>
          </RevealOnScroll>
        </Scroll3DFrame>
      </section>

      {/* NATIVE / NEARBY PLACES FILTER */}
      <section id="nearby" className="section shell">
        <Scroll3DFrame>
          <RevealOnScroll>
            <NearbyNativePlaces />
          </RevealOnScroll>
        </Scroll3DFrame>
      </section>

      {/* SMART RUPEE ORBIT PLANNER */}
      <section className="section shell">
        <Scroll3DFrame>
          <RevealOnScroll>
            <div
              className="glass-panel"
              style={{
                padding: 'clamp(24px, 4vw, 44px)',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
                gap: '34px',
                alignItems: 'center',
                background: 'linear-gradient(125deg, var(--panel-background), var(--accent-soft))',
              }}
            >
              <div>
                <div className="eyebrow">Tailored in Rupees (₹)</div>
                <h2 className="display" style={{ margin: '14px 0', fontSize: 'clamp(1.9rem, 3.5vw, 3rem)' }}>
                  Your next trip,<br />in your own orbit.
                </h2>
                <p className="muted" style={{ margin: 0 }}>
                  Slide your Indian Rupee budget and travel mood to discover your next getaway.
                </p>
              </div>
              <div style={{ display: 'grid', gap: '16px' }}>
                <div className="field">
                  <label htmlFor="home-mood">Your kind of escape</label>
                  <select id="home-mood" value={mood} onChange={(e) => setMood(e.target.value)}>
                    <option>Surprise me</option>
                    <option>Ocean and slow mornings</option>
                    <option>City lights and heritage palaces</option>
                    <option>Mountains and misty valleys</option>
                    <option>Culture, colour and craft</option>
                  </select>
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span className="muted">Comfortable budget</span>
                    <strong style={{ color: 'var(--accent-text)' }}>{formatCurrency(budget)}</strong>
                  </div>
                  <input
                    type="range"
                    min={10000}
                    max={250000}
                    step={5000}
                    value={budget}
                    onChange={(e) => setBudget(Number(e.target.value))}
                    style={{ width: '100%', accentColor: 'var(--coral)' }}
                  />
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span className="muted">Travellers</span>
                    <strong>{people} {people === 1 ? 'person' : 'people'}</strong>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={8}
                    value={people}
                    onChange={(e) => setPeople(Number(e.target.value))}
                    style={{ width: '100%', accentColor: 'var(--coral)' }}
                  />
                </div>
                <button type="button" className="button button-coral" onClick={handlePlan}>
                  <Sparkles size={16} /> Find my somewhere
                </button>
                {plannerSuggestion && (
                  <div
                    className="animate-rise"
                    style={{
                      padding: '14px 16px',
                      borderRadius: '14px',
                      border: '1px solid rgba(244,78,43,0.4)',
                      background: 'rgba(244,78,43,0.1)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                    }}
                  >
                    <div>
                      <strong>Recommended: {plannerSuggestion}</strong>
                      <div className="muted" style={{ fontSize: '13px' }}>
                        Tailored for {people} traveller(s) around {formatCurrency(budget)}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="button button-quiet"
                      style={{ minHeight: '36px', padding: '0 14px', fontSize: '13px' }}
                      onClick={() => navigate(`/flights?to=${encodeURIComponent(plannerSuggestion)}`)}
                    >
                      Explore ↗
                    </button>
                  </div>
                )}
              </div>
            </div>
          </RevealOnScroll>
        </Scroll3DFrame>
      </section>

      {/* IMAGE-BASED PLACE SUGGESTER */}
      <section id="image-ai" className="section shell">
        <Scroll3DFrame>
          <RevealOnScroll>
            <ImagePlaceSuggester />
          </RevealOnScroll>
        </Scroll3DFrame>
      </section>

      {/* DESTINATIONS */}
      <section id="destinations" className="section shell">
        <Scroll3DFrame>
          <RevealOnScroll>
            <div className="section-heading">
              <div>
                <div className="eyebrow">Postcards from elsewhere</div>
                <h2 className="display">Somewhere you<br />haven’t been yet.</h2>
              </div>
              <p>Explore places by name, region, or interest, with map coordinates and local fares.</p>
            </div>
            <label htmlFor="destination-search" style={{ display: 'block', marginBottom: '8px', color: 'var(--accent-text)', fontSize: '13px', fontWeight: 700 }}>
              Search destinations by place, region, or interest
            </label>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap' }}>
              <input
                id="destination-search"
                type="search"
                value={destinationSearch}
                onChange={(event) => {
                  setDestinationSearch(event.target.value);
                  if (event.target.value.trim()) setFilter('all');
                }}
                placeholder="Search a place or region, e.g. Tamil Nadu"
                style={{
                  flex: '1 1 240px',
                  minWidth: 0,
                  minHeight: '48px',
                  padding: '0 16px',
                  border: '1px solid var(--line)',
                  borderRadius: '14px',
                  background: 'var(--night)',
                  color: 'var(--cloud)',
                }}
              />
              {destinationSearch && (
                <button
                  type="button"
                  className="button button-quiet"
                  style={{ minHeight: '48px', padding: '0 16px' }}
                  onClick={() => setDestinationSearch('')}
                >
                  <X size={15} /> Clear
                </button>
              )}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '22px' }}>
              {(['all', 'coast', 'culture', 'nature'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  className={filter === cat ? 'button button-coral' : 'button button-quiet'}
                  style={{ minHeight: '40px', padding: '0 16px', textTransform: 'capitalize' }}
                >
                  {cat === 'all' ? 'All places' : cat}
                </button>
              ))}
              {['Tamil Nadu', 'Kerala', 'Rajasthan', 'Karnataka'].map((stateChip) => (
                <button
                  key={stateChip}
                  type="button"
                  onClick={() => {
                    setDestinationSearch(stateChip);
                    setFilter('all');
                  }}
                  className={
                    normalizedDestinationSearch === stateChip.toLowerCase()
                      ? 'button button-coral'
                      : 'button button-quiet'
                  }
                  style={{ minHeight: '40px', padding: '0 14px', fontSize: '13px' }}
                >
                  {stateChip}
                </button>
              ))}
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))',
                gap: '16px',
              }}
            >
              {filteredDestinations.slice(0, destLimit.limit).map((place) => (
                <DestinationCard
                  key={place.id}
                  place={place}
                  onExplore={(p, resolved) => setSelectedPlaceModal({ place: p, resolved })}
                />
              ))}
            </div>
            <ViewMoreControl
              total={filteredDestinations.length}
              visible={destLimit.limit}
              onViewMore={destLimit.showMore}
              onShowLess={destLimit.showLess}
              label="destinations"
            />
            {filteredDestinations.length === 0 && (
              <div className="glass-panel" role="status" style={{ padding: '20px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                <p className="muted" style={{ margin: 0 }}>
                  No destinations match “{destinationSearch}”. Try a city, state (like Tamil Nadu), or travel interest.
                </p>
                <button
                  type="button"
                  className="button button-quiet"
                  style={{ minHeight: '38px', padding: '0 14px', fontSize: '13px' }}
                  onClick={() => {
                    setDestinationSearch('');
                    setFilter('all');
                  }}
                >
                  Show all destinations
                </button>
              </div>
            )}
          </RevealOnScroll>
        </Scroll3DFrame>
      </section>

      {/* INTERACTIVE 3D VIDEO-PATTERN HUB */}
      <section id="globe" className="section shell">
        <Scroll3DFrame>
          <RevealOnScroll>
            <div className="section-heading">
              <div>
                <div className="eyebrow">Destination Network</div>
                <h2 className="display">Move across borders<br />with visual depth.</h2>
              </div>
                <p>Pick any destination name and chat with our animated cartoon travel bot.</p>
            </div>
            <InteractiveGlobe3D />
          </RevealOnScroll>
        </Scroll3DFrame>
      </section>

      {/* CURATED PACKAGES */}
      <section className="section shell">
        <Scroll3DFrame>
          <RevealOnScroll>
            <div className="section-heading">
              <div>
                <div className="eyebrow">Curated Escapes</div>
                <h2 className="display">Escapes worth<br />looking forward to.</h2>
              </div>
              <Link to="/holidays" className="button button-quiet">
                All Escapes ↗
              </Link>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '16px' }}>
              {HOLIDAY_PACKAGES.slice(0, holidayLimit.limit).map((pkg) => (
                <article key={pkg.id} className="unique-ticket-card" style={{ borderRadius: '22px' }}>
                  <SafeImage src={pkg.imageUrl} alt={pkg.name} fallbackLabel="Escape photo" style={{ width: '100%', height: '210px' }} />
                  <div style={{ padding: '20px', display: 'grid', gap: '10px' }}>
                    <span style={{ color: 'var(--accent-text)', fontSize: '13px', fontWeight: 600 }}>{pkg.place}</span>
                    <h3 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '21px' }}>{pkg.name}</h3>
                    <p className="muted" style={{ margin: 0, fontSize: '14px' }}>{pkg.rating}</p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                      <span className="muted" style={{ fontSize: '13px' }}>Example itinerary · Not bookable</span>
                      <Link
                        to="/holidays"
                        className="button button-coral"
                        style={{ minHeight: '38px', padding: '0 14px', fontSize: '13px' }}
                      >
                        Explore ideas ↗
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            <ViewMoreControl
              total={HOLIDAY_PACKAGES.length}
              visible={holidayLimit.limit}
              onViewMore={holidayLimit.showMore}
              onShowLess={holidayLimit.showLess}
              label="escapes"
            />
          </RevealOnScroll>
        </Scroll3DFrame>
      </section>

      {/* WARM ALABASTER OFFERS SECTION */}
      <section id="offers" className="section" style={{ background: '#e8eaed', color: '#11161c' }}>
        <div className="shell">
          <div className="section-heading">
            <div>
              <div className="eyebrow" style={{ color: '#f44e2b' }}>Exclusive Rupee Offers</div>
              <h2 className="display" style={{ color: '#11161c' }}>Good things travel<br />with you.</h2>
            </div>
            <p style={{ color: '#4c5b67' }}>Copy any promo code to unlock instant ₹ savings at checkout.</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))', gap: '16px' }}>
            {OFFERS_DATA.slice(0, offerLimit.limit).map((offer, i) => (
              <article
                key={offer.id}
                style={{
                  padding: '26px',
                  borderRadius: '24px',
                  background: i === 0 ? '#d8e6ea' : i === 1 ? '#f4dfd7' : '#dde2e7',
                  border: '1px solid rgba(17,22,28,0.08)',
                  display: 'grid',
                  gap: '12px',
                  alignContent: 'space-between',
                }}
              >
                <div>
                  <span style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.12em', color: '#f44e2b' }}>
                    {offer.eyebrow.toUpperCase()}
                  </span>
                  <h3 style={{ margin: '10px 0 6px', fontFamily: 'var(--serif)', fontSize: '24px' }}>{offer.title}</h3>
                  <p style={{ margin: 0, color: '#46545f', fontSize: '14px' }}>{offer.description}</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '8px' }}>
                  <strong style={{ padding: '7px 12px', border: '1px dashed rgba(17,22,28,0.4)', borderRadius: '9px' }}>
                    {offer.code}
                  </strong>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(offer.code)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      minHeight: '38px',
                      padding: '0 14px',
                      border: 0,
                      borderRadius: '999px',
                      background: '#11161c',
                      color: '#fff',
                      cursor: 'pointer',
                    }}
                  >
                    <Copy size={13} /> Copy code
                  </button>
                </div>
              </article>
            ))}
          </div>
          <ViewMoreControl
            total={OFFERS_DATA.length}
            visible={offerLimit.limit}
            onViewMore={offerLimit.showMore}
            onShowLess={offerLimit.showLess}
            label="offers"
          />
        </div>
      </section>

      {/* PLACE DETAIL MODAL */}
      {selectedPlaceModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedPlaceModal.place.name} details`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedPlaceModal(null);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 82,
            display: 'grid',
            placeItems: 'center',
            padding: '18px',
            background: 'rgba(8,10,12,0.78)',
            backdropFilter: 'blur(12px)',
          }}
        >
          <div className="glass-panel animate-rise" style={{ width: 'min(580px, 100%)', maxHeight: '90svh', overflowY: 'auto', background: 'var(--night)', position: 'relative' }}>
            <button
              type="button"
              className="icon-button"
              aria-label="Close destination modal"
              onClick={() => setSelectedPlaceModal(null)}
              style={{
                position: 'absolute',
                top: '12px',
                right: '12px',
                zIndex: 3,
                background: 'var(--glass-heavy)',
              }}
            >
              <X size={16} />
            </button>
            <SafeImage
              src={selectedPlaceModal.resolved?.imageUrl || selectedPlaceModal.place.fallbackImage}
              alt={selectedPlaceModal.place.name}
              fallbackLabel="Destination photo"
              style={{ width: '100%', height: '240px' }}
            />
            <div style={{ padding: '22px', display: 'grid', gap: '12px' }}>
              <h2 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '28px' }}>
                {selectedPlaceModal.place.name}, {selectedPlaceModal.place.region}
              </h2>
              <p className="muted" style={{ margin: 0, fontSize: '14px' }}>
                {selectedPlaceModal.resolved?.summary || selectedPlaceModal.place.description}
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  className="button button-coral"
                  onClick={() => {
                    const name = selectedPlaceModal.place.name;
                    setSelectedPlaceModal(null);
                    navigate(`/flights?to=${encodeURIComponent(name)}`);
                  }}
                >
                  Book Flight ↗
                </button>
                <button
                  type="button"
                  className="button button-quiet"
                  onClick={() => {
                    const name = selectedPlaceModal.place.name;
                    setSelectedPlaceModal(null);
                    navigate(`/hotels?city=${encodeURIComponent(name)}`);
                  }}
                >
                  Find Hotels
                </button>
                {selectedPlaceModal.resolved?.googleMapsUrl && (
                  <a
                    href={selectedPlaceModal.resolved.googleMapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="button button-quiet"
                  >
                    <MapPin size={15} /> Google Maps <ExternalLink size={13} />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
