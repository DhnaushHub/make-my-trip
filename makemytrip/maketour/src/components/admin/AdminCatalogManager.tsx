import { useCallback, useEffect, useMemo, useState } from 'react';
import { Edit2, Eye, Plus, Search } from 'lucide-react';
import type { Bus, Cab, Flight, Hotel, Restaurant, TourismDestination, Train } from '../../types';
import {
  createAdminBus,
  createAdminCab,
  createAdminDestination,
  createAdminFlight,
  createAdminHotel,
  createAdminRestaurant,
  createAdminTrain,
  deleteAdminBus,
  deleteAdminCab,
  deleteAdminDestination,
  deleteAdminFlight,
  deleteAdminHotel,
  deleteAdminRestaurant,
  deleteAdminTrain,
  fetchAdminBuses,
  fetchAdminCabs,
  fetchAdminDestinations,
  fetchAdminFlights,
  fetchAdminHotels,
  fetchAdminRestaurants,
  fetchAdminTrains,
  reactivateAdminBus,
  reactivateAdminCab,
  reactivateAdminDestination,
  reactivateAdminFlight,
  reactivateAdminHotel,
  reactivateAdminRestaurant,
  reactivateAdminTrain,
  updateAdminBus,
  updateAdminCab,
  updateAdminDestination,
  updateAdminFlight,
  updateAdminHotel,
  updateAdminRestaurant,
  updateAdminTrain,
  type PaginatedResponse,
} from '../../services/tourism/tourismService';
import { AdminConfirmDialog } from './AdminConfirmDialog';
import { AdminDataTable, type Column } from './AdminDataTable';
import { AdminDetailPanel } from './AdminDetailPanel';
import { AdminFormField } from './AdminFormField';
import { AdminPagination } from './AdminPagination';
import { AdminStatusControl } from './AdminStatusControl';

export type AdminCatalogKind = 'destinations' | 'flights' | 'trains' | 'buses' | 'cabs' | 'hotels' | 'restaurants';
type CatalogItem = Record<string, unknown> & { id: string; active?: boolean };
type FieldType = 'text' | 'number' | 'date' | 'time' | 'datetime-local' | 'textarea' | 'list' | 'json' | 'boolean';
interface CatalogField {
  key: string;
  label: string;
  type?: FieldType;
  required?: boolean;
  summary?: boolean;
  min?: number;
  max?: number;
  description?: string;
}
interface CatalogConfig {
  title: string;
  singular: string;
  nameKey: string;
  fields: CatalogField[];
  filters?: string[];
  list: (page: number, size: number, search: string, filters: Record<string, string>) => Promise<PaginatedResponse<CatalogItem>>;
  create: (body: Partial<CatalogItem>) => Promise<unknown>;
  update: (id: string, body: Partial<CatalogItem>) => Promise<unknown>;
  deactivate: (id: string) => Promise<unknown>;
  reactivate: (id: string) => Promise<unknown>;
}

const asPage = <T,>(page: PaginatedResponse<T>): PaginatedResponse<CatalogItem> =>
  page as unknown as PaginatedResponse<CatalogItem>;
const asPartial = <T,>(body: Partial<CatalogItem>): Partial<T> => body as unknown as Partial<T>;

const configs: Record<AdminCatalogKind, CatalogConfig> = {
  destinations: {
    title: 'Destinations', singular: 'Destination', nameKey: 'name', filters: ['state', 'district', 'category'],
    fields: [
      { key: 'destinationCode', label: 'Destination code' },
      { key: 'name', label: 'Destination name', required: true, summary: true },
      { key: 'country', label: 'Country', required: true },
      { key: 'state', label: 'State', required: true, summary: true },
      { key: 'district', label: 'District', required: true, summary: true },
      { key: 'townOrVillage', label: 'Town or village' },
      { key: 'category', label: 'Category', required: true },
      { key: 'description', label: 'Description', type: 'textarea' },
      { key: 'bestSeason', label: 'Best season' },
      { key: 'popularAttractions', label: 'Popular attractions', type: 'list' },
      { key: 'latitude', label: 'Latitude (do not guess)', type: 'number', min: -90, max: 90 },
      { key: 'longitude', label: 'Longitude (do not guess)', type: 'number', min: -180, max: 180 },
      { key: 'imageUrl', label: 'Image URL' }, { key: 'imageSource', label: 'Image source' },
      { key: 'nearbyHub', label: 'Nearby hub' }, { key: 'tags', label: 'Tags', type: 'list' },
      { key: 'verified', label: 'Verified', type: 'boolean' }, { key: 'popular', label: 'Popular', type: 'boolean' },
    ],
    list: async (p, s, q, filters) => asPage(await fetchAdminDestinations({ page: p, size: s, q: q || undefined, state: filters.state || undefined, district: filters.district || undefined, category: filters.category || undefined })),
    create: (b) => createAdminDestination(asPartial<TourismDestination>(b)), update: (id, b) => updateAdminDestination(id, asPartial<TourismDestination>(b)),
    deactivate: deleteAdminDestination, reactivate: reactivateAdminDestination,
  },
  flights: {
    title: 'Flights', singular: 'Flight', nameKey: 'flightNo',
    fields: [
      { key: 'flightNo', label: 'Flight number', required: true, summary: true },
      { key: 'airline', label: 'Airline', required: true, summary: true },
      { key: 'from', label: 'Source', required: true, summary: true },
      { key: 'to', label: 'Destination', required: true, summary: true },
      { key: 'scheduledDate', label: 'Scheduled date', type: 'date', required: true },
      { key: 'departureTime', label: 'Departure time', required: true },
      { key: 'arrivalTime', label: 'Arrival time', required: true },
      { key: 'duration', label: 'Duration', required: true },
      { key: 'price', label: 'Fare (INR)', type: 'number', min: 0, required: true, summary: true },
      { key: 'availableSeats', label: 'Available seats', type: 'number', min: 0, required: true },
      { key: 'cabinClass', label: 'Cabin class', required: true },
      { key: 'stops', label: 'Stops' }, { key: 'baggageInfo', label: 'Baggage information' },
      { key: 'baggageAllowanceKg', label: 'Baggage allowance (kg)', type: 'number', min: 0 },
      { key: 'destinationId', label: 'Destination record ID', description: 'Optional catalogue relationship; use an existing destination ID.' },
    ],
    list: async (p, s, q) => asPage(await fetchAdminFlights({ page: p, size: s, search: q || undefined })),
    create: (b) => createAdminFlight(asPartial<Flight>(b)), update: (id, b) => updateAdminFlight(id, asPartial<Flight>(b)),
    deactivate: deleteAdminFlight, reactivate: reactivateAdminFlight,
  },
  trains: {
    title: 'Trains', singular: 'Train', nameKey: 'trainNumber',
    fields: [
      { key: 'trainNumber', label: 'Train number', required: true, summary: true },
      { key: 'trainName', label: 'Train name', required: true, summary: true },
      { key: 'source', label: 'Source', required: true, summary: true },
      { key: 'destination', label: 'Destination', required: true, summary: true },
      { key: 'departureTime', label: 'Departure', type: 'datetime-local', required: true },
      { key: 'arrivalTime', label: 'Arrival', type: 'datetime-local', required: true },
      { key: 'trainClass', label: 'Travel class', required: true },
      { key: 'price', label: 'Class fare (INR)', type: 'number', min: 0, required: true, summary: true },
      { key: 'availableSeats', label: 'Available seats', type: 'number', min: 0, required: true },
      { key: 'duration', label: 'Duration' }, { key: 'runningDays', label: 'Running days', type: 'list' },
      { key: 'availableClasses', label: 'Available classes', type: 'list' },
      { key: 'distanceKm', label: 'Distance (km)', type: 'number', min: 0 },
      { key: 'runningStatus', label: 'Running status' }, { key: 'coach', label: 'Coach' },
      { key: 'departureDateStr', label: 'Departure date', type: 'date' },
      { key: 'destinationId', label: 'Destination record ID', description: 'Optional catalogue relationship; use an existing destination ID.' },
    ],
    list: async (p, s, q) => asPage(await fetchAdminTrains({ page: p, size: s, search: q || undefined })),
    create: (b) => createAdminTrain(asPartial<Train>(b)), update: (id, b) => updateAdminTrain(id, asPartial<Train>(b)),
    deactivate: deleteAdminTrain, reactivate: reactivateAdminTrain,
  },
  buses: {
    title: 'Buses', singular: 'Bus', nameKey: 'operatorName',
    fields: [
      { key: 'operatorName', label: 'Bus operator', required: true, summary: true },
      { key: 'busNumber', label: 'Bus number', summary: true },
      { key: 'source', label: 'Source', required: true, summary: true },
      { key: 'destination', label: 'Destination', required: true, summary: true },
      { key: 'busType', label: 'Bus type', required: true },
      { key: 'departureDateStr', label: 'Scheduled date', type: 'date', required: true },
      { key: 'departureTime', label: 'Departure time', type: 'datetime-local', required: true },
      { key: 'arrivalTime', label: 'Arrival time', type: 'datetime-local' },
      { key: 'duration', label: 'Duration' },
      { key: 'price', label: 'Fare per seat (INR)', type: 'number', min: 0, required: true, summary: true },
      { key: 'totalSeats', label: 'Total seats', type: 'number', min: 0, required: true },
      { key: 'availableSeats', label: 'Available seats', type: 'number', min: 0, required: true },
      { key: 'bookedSeats', label: 'Booked seat IDs', type: 'list', description: 'Preserves existing booked seats when editing.' },
      { key: 'boardingLocation', label: 'Boarding location' }, { key: 'droppingLocation', label: 'Dropping location' },
      { key: 'destinationId', label: 'Destination record ID', description: 'Optional catalogue relationship; use an existing destination ID.' },
    ],
    list: async (p, s, q) => asPage(await fetchAdminBuses({ page: p, size: s, search: q || undefined })),
    create: (b) => createAdminBus(asPartial<Bus>(b)), update: (id, b) => updateAdminBus(id, asPartial<Bus>(b)),
    deactivate: deleteAdminBus, reactivate: reactivateAdminBus,
  },
  cabs: {
    title: 'Cabs', singular: 'Cab', nameKey: 'providerName',
    fields: [
      { key: 'providerName', label: 'Provider name', required: true, summary: true },
      { key: 'source', label: 'Source', required: true, summary: true },
      { key: 'destination', label: 'Destination', required: true, summary: true },
      { key: 'vehicleType', label: 'Vehicle type', required: true },
      { key: 'vehicleNumber', label: 'Vehicle number' }, { key: 'category', label: 'Vehicle category' },
      { key: 'availableDate', label: 'Available date', type: 'date', required: true },
      { key: 'pickupTime', label: 'Pickup time', type: 'time' },
      { key: 'price', label: 'Sample fare (INR)', type: 'number', min: 0, required: true, summary: true },
      { key: 'baseFare', label: 'DEMO base fare (INR)', type: 'number', min: 0 },
      { key: 'perKmRate', label: 'DEMO per-km rate (INR)', type: 'number', min: 0 },
      { key: 'waitingChargePerHour', label: 'DEMO waiting rate / hour (INR)', type: 'number', min: 0 },
      { key: 'availableSeats', label: 'Available seats', type: 'number', min: 0, required: true },
      { key: 'etaMinutes', label: 'ETA (minutes)', type: 'number', min: 0 },
      { key: 'distanceKm', label: 'Sample distance (km)', type: 'number', min: 0 },
      { key: 'estimatedDurationMinutes', label: 'Estimated duration (minutes)', type: 'number', min: 0 },
      { key: 'destinationId', label: 'Destination record ID', description: 'Optional catalogue relationship; use an existing destination ID.' },
    ],
    list: async (p, s, q) => asPage(await fetchAdminCabs({ page: p, size: s, search: q || undefined })),
    create: (b) => createAdminCab(asPartial<Cab>(b)), update: (id, b) => updateAdminCab(id, asPartial<Cab>(b)),
    deactivate: deleteAdminCab, reactivate: reactivateAdminCab,
  },
  hotels: {
    title: 'Hotels', singular: 'Hotel', nameKey: 'hotelName',
    fields: [
      { key: 'hotelName', label: 'Hotel name', required: true, summary: true },
      { key: 'destinationId', label: 'Destination ID', required: true, description: 'Must refer to an existing destination.' },
      { key: 'location', label: 'Location / city', required: true, summary: true },
      { key: 'address', label: 'Address' }, { key: 'propertyType', label: 'Property type' },
      { key: 'description', label: 'Description', type: 'textarea' },
      { key: 'checkInDate', label: 'Check-in available from', type: 'date', required: true },
      { key: 'checkOutDate', label: 'Check-out available until', type: 'date', required: true },
      { key: 'checkInTime', label: 'Check-in time', type: 'time' }, { key: 'checkOutTime', label: 'Check-out time', type: 'time' },
      { key: 'pricePerNight', label: 'Price per night (INR)', type: 'number', min: 0, required: true, summary: true },
      { key: 'availableRooms', label: 'Available rooms', type: 'number', min: 0, required: true },
      { key: 'maxGuests', label: 'Maximum guests', type: 'number', min: 0, required: true },
      { key: 'amenities', label: 'Amenities (comma separated)', required: true },
      { key: 'roomTypes', label: 'Room types (JSON)', type: 'json', description: 'Optional JSON array following the existing room type model.' },
      { key: 'supportedExtras', label: 'Supported extras (JSON)', type: 'json', description: 'Optional explicitly configured DEMO extras.' },
      { key: 'starRating', label: 'Existing star rating', type: 'number', min: 0 },
      { key: 'rating', label: 'Existing sample rating', type: 'number', min: 0 },
      { key: 'reviewCount', label: 'Existing review count', type: 'number', min: 0 },
      { key: 'district', label: 'District' }, { key: 'state', label: 'State' },
      { key: 'latitude', label: 'Latitude (existing value only)', type: 'number', min: -90 },
      { key: 'longitude', label: 'Longitude (existing value only)', type: 'number', min: -180 },
      { key: 'imageUrl', label: 'Image URL' }, { key: 'imageSource', label: 'Image source' },
    ],
    list: async (p, s, q) => asPage(await fetchAdminHotels({ page: p, size: s, search: q || undefined })),
    create: (b) => createAdminHotel(asPartial<Hotel>(b)), update: (id, b) => updateAdminHotel(id, asPartial<Hotel>(b)),
    deactivate: deleteAdminHotel, reactivate: reactivateAdminHotel,
  },
  restaurants: {
    title: 'Restaurants', singular: 'Restaurant', nameKey: 'restaurantName',
    fields: [
      { key: 'restaurantName', label: 'Restaurant name', required: true, summary: true },
      { key: 'destinationId', label: 'Destination ID', required: true, description: 'Must refer to an existing destination.' },
      { key: 'city', label: 'City', required: true, summary: true },
      { key: 'address', label: 'Address' }, { key: 'cuisine', label: 'Cuisine' },
      { key: 'openingHours', label: 'Opening hours' }, { key: 'priceCategory', label: 'Price category' },
      { key: 'maxGuests', label: 'Maximum guest capacity', type: 'number', min: 1, required: true },
      { key: 'sampleRating', label: 'Existing sample rating', type: 'number', min: 0 },
      { key: 'availableTables', label: 'Available tables', type: 'number', min: 0 },
      { key: 'availableTimeSlots', label: 'Opening time slots', type: 'list' },
      { key: 'tableNumbers', label: 'Table numbers', type: 'list' },
      { key: 'reservedSlots', label: 'Existing reserved slots', type: 'list', description: 'Preserves reservation history when editing.' },
      { key: 'reservationDate', label: 'Reservation date (if configured)', type: 'date' },
      { key: 'reservationTime', label: 'Reservation time (if configured)', type: 'time' },
      { key: 'reservationFee', label: 'Explicit reservation charge (INR)', type: 'number', min: 0, description: 'Leave blank unless an existing charge is explicitly configured; no charge is invented.' },
      { key: 'reservationChargeRule', label: 'Existing reservation charge rule' },
      { key: 'occasion', label: 'Occasion' }, { key: 'imageUrl', label: 'Image URL' }, { key: 'imageSource', label: 'Image source' },
      { key: 'priceRangeMin', label: 'Existing menu price range minimum', type: 'number', min: 0 },
      { key: 'priceRangeMax', label: 'Existing menu price range maximum', type: 'number', min: 0 },
    ],
    list: async (p, s, q) => asPage(await fetchAdminRestaurants({ page: p, size: s, search: q || undefined })),
    create: (b) => createAdminRestaurant(asPartial<Restaurant>(b)), update: (id, b) => updateAdminRestaurant(id, asPartial<Restaurant>(b)),
    deactivate: deleteAdminRestaurant, reactivate: reactivateAdminRestaurant,
  },
};

function inputValue(field: CatalogField, value: unknown): string {
  if (value == null) return field.type === 'boolean' ? 'false' : '';
  if (field.type === 'boolean') return value ? 'true' : 'false';
  if (field.type === 'list') return Array.isArray(value) ? value.join(', ') : String(value);
  if (field.type === 'json') return JSON.stringify(value, null, 2);
  const text = String(value);
  return field.type === 'datetime-local' ? text.slice(0, 16) : text;
}

function fieldValue(field: CatalogField, value: string): unknown {
  if (field.type === 'boolean') return value === 'true';
  if (!value.trim()) return undefined;
  if (field.type === 'number') return Number(value);
  if (field.type === 'list') return value.split(',').map((entry) => entry.trim()).filter(Boolean);
  if (field.type === 'json') return JSON.parse(value) as unknown;
  if (field.type === 'datetime-local' && value.length === 16) return `${value}:00`;
  return value.trim();
}

export function AdminCatalogManager({ kind, notify }: { kind: AdminCatalogKind; notify: (message: string, type: 'success' | 'error') => void }) {
  const config = configs[kind];
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [page, setPage] = useState({ currentPage: 0, pageSize: 20, totalRecords: 0, totalPages: 0 });
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({ state: '', district: '', category: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [selected, setSelected] = useState<CatalogItem | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [dialogItem, setDialogItem] = useState<CatalogItem | null>(null);
  const [detailItem, setDetailItem] = useState<CatalogItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await config.list(page.currentPage, page.pageSize, search, filters);
      setItems(response.items);
      setPage({ currentPage: response.currentPage, pageSize: response.pageSize, totalRecords: response.totalRecords, totalPages: response.totalPages });
    } catch (error) {
      notify(error instanceof Error ? error.message : `Could not load ${config.title.toLowerCase()}.`, 'error');
    } finally {
      setLoading(false);
    }
  }, [config, page.currentPage, page.pageSize, search, filters, notify]);

  useEffect(() => { void load(); }, [load]);

  const openForm = (item?: CatalogItem) => {
    setSelected(item ?? null);
    setFormError('');
    const initial: Record<string, string> = {};
    for (const field of config.fields) initial[field.key] = inputValue(field, item?.[field.key]);
    setForm(initial);
  };

  const columns = useMemo<Column<CatalogItem>[]>(() => {
    const summaryFields = config.fields.filter((field) => field.summary).slice(0, 4);
    return [
      ...summaryFields.map((field) => ({ key: field.key, label: field.label, render: (row: CatalogItem) => String(row[field.key] ?? '—') })),
      { key: 'active', label: 'Status', render: (row) => <span className={`status-badge ${row.active === false ? 'status-badge--cancelled' : 'status-badge--confirmed'}`}>{row.active === false ? 'Inactive' : 'Active'}</span> },
      { key: 'actions', label: 'Actions', render: (row) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="button button-quiet" aria-label={`View ${String(row[config.nameKey] ?? config.title)}`} onClick={(event) => { event.stopPropagation(); setDetailItem(row); }} style={{ padding: '6px 8px' }}><Eye size={15} /></button>
          <button type="button" className="button button-quiet" aria-label={`Edit ${String(row[config.nameKey] ?? config.title)}`} onClick={(event) => { event.stopPropagation(); openForm(row); }} style={{ padding: '6px 8px' }}><Edit2 size={15} /></button>
          <span title={row.active === false ? 'Reactivate listing' : 'Deactivate listing'}>
            <AdminStatusControl active={row.active !== false} onToggle={() => setDialogItem(row)} size="small" />
          </span>
        </div>
      ) },
    ];
  }, [config]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const errors: string[] = [];
    const values: Record<string, unknown> = {};
    try {
      for (const field of config.fields) {
        const raw = form[field.key] ?? '';
        if (field.required && !raw.trim()) errors.push(`${field.label} is required.`);
        if (field.type === 'number' && raw.trim()) {
          const number = Number(raw);
          if (!Number.isFinite(number)) errors.push(`${field.label} must be a valid number.`);
          else if (field.min !== undefined && number < field.min) errors.push(`${field.label} must be at least ${field.min}.`);
        }
        if (field.type === 'datetime-local' && raw.trim() && Number.isNaN(Date.parse(raw))) errors.push(`${field.label} must be a valid date and time.`);
        if (field.type === 'date' && raw.trim() && Number.isNaN(Date.parse(`${raw}T00:00:00`))) errors.push(`${field.label} must be a valid date.`);
        const parsed = fieldValue(field, raw);
        if (parsed !== undefined) values[field.key] = parsed;
      }
      if (kind === 'destinations' || kind === 'hotels') {
        const latitude = values.latitude;
        const longitude = values.longitude;
        if ((latitude === undefined) !== (longitude === undefined)) errors.push('Latitude and longitude must both be supplied or both be left blank.');
        if (typeof latitude === 'number' && (latitude < -90 || latitude > 90)) errors.push('Latitude must be between -90 and 90.');
        if (typeof longitude === 'number' && (longitude < -180 || longitude > 180)) errors.push('Longitude must be between -180 and 180.');
      }
      if (kind === 'hotels') {
        if (String(values.checkOutDate ?? '') <= String(values.checkInDate ?? '')) errors.push('Check-out availability must be later than check-in availability.');
      }
      if (kind === 'restaurants' && Number(values.priceRangeMin) > Number(values.priceRangeMax) && values.priceRangeMax !== undefined) errors.push('Minimum menu range cannot exceed maximum menu range.');
      if (kind === 'buses' && Number(values.availableSeats) > Number(values.totalSeats)) errors.push('Available seats cannot exceed total seats.');
      if (kind === 'trains' && values.departureTime && values.arrivalTime && String(values.arrivalTime) <= String(values.departureTime)) errors.push('Train arrival must be after departure.');
      if (kind === 'buses' && values.departureTime && values.arrivalTime && String(values.arrivalTime) <= String(values.departureTime)) errors.push('Bus arrival must be after departure.');
    } catch (error) {
      setFormError(error instanceof Error ? `Invalid structured field: ${error.message}` : 'A structured field contains invalid JSON.');
      return;
    }
    if (errors.length) { setFormError(errors[0]); return; }

    setSaving(true);
    setFormError('');
    try {
      const payload = selected ? { ...selected, ...values } : values;
      if (selected) await config.update(selected.id, payload);
      else await config.create(payload);
      setSelected(null);
      setForm({});
      notify(`${config.singular} ${selected ? 'updated' : 'created'} successfully.`, 'success');
      await load();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : `Could not save ${config.title.toLowerCase()}.`);
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async () => {
    if (!dialogItem) return;
    try {
      if (dialogItem.active === false) await config.reactivate(dialogItem.id);
      else await config.deactivate(dialogItem.id);
      notify(`${config.singular} ${dialogItem.active === false ? 'reactivated' : 'deactivated'}.`, 'success');
      setDialogItem(null);
      await load();
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Could not update listing status.', 'error');
    }
  };

  return (
    <section style={{ display: 'grid', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <h1 className="display" style={{ fontSize: 'clamp(1.5rem, 3vw, 2rem)', margin: 0 }}>{config.title}</h1>
        <button type="button" className="button button-coral" onClick={() => openForm()}><Plus size={16} /> Add {config.singular}</button>
      </div>
      <form className="glass-panel" onSubmit={(event) => { event.preventDefault(); setPage((current) => ({ ...current, currentPage: 0 })); setSearch(searchInput.trim()); }} style={{ padding: 14, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <label style={{ flex: '1 1 220px', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Search size={17} aria-hidden="true" />
          <input aria-label={`Search ${config.title.toLowerCase()}`} value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder={`Search ${config.title.toLowerCase()}...`} style={{ flex: 1, minWidth: 0, padding: '9px 11px', borderRadius: 8, border: '1px solid var(--field-border)', background: 'var(--field-background)', color: 'var(--cloud)' }} />
        </label>
        {config.filters?.map((key) => <input key={key} aria-label={`Filter by ${key}`} placeholder={`Filter by ${key}`} value={filters[key] ?? ''} onChange={(event) => setFilters((current) => ({ ...current, [key]: event.target.value }))} style={{ minWidth: 130, padding: '9px 11px', borderRadius: 8, border: '1px solid var(--field-border)', background: 'var(--field-background)', color: 'var(--cloud)' }} />)}
        <button type="submit" className="button button-quiet">Search / filter</button>
      </form>
      <AdminDataTable data={items} columns={columns} rowIdKey="id" loading={loading} emptyMessage={`No ${config.title.toLowerCase()} found.`} />
      <AdminPagination currentPage={page.currentPage} pageSize={page.pageSize} totalRecords={page.totalRecords} onPageChange={(currentPage) => setPage((current) => ({ ...current, currentPage }))} onPageSizeChange={(pageSize) => setPage((current) => ({ ...current, currentPage: 0, pageSize }))} />

      <AdminDetailPanel isOpen={Boolean(detailItem)} title={`${config.singular} details`} onClose={() => setDetailItem(null)}>
        {detailItem && <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px 20px', margin: 0 }}>
          {config.fields.map((field) => <div key={field.key}><dt className="muted" style={{ fontSize: 12 }}>{field.label}</dt><dd style={{ margin: '4px 0 0', overflowWrap: 'anywhere' }}>{inputValue(field, detailItem[field.key]) || '—'}</dd></div>)}
          <div><dt className="muted" style={{ fontSize: 12 }}>Status</dt><dd style={{ margin: '4px 0 0' }}>{detailItem.active === false ? 'Inactive' : 'Active'}</dd></div>
        </dl>}
      </AdminDetailPanel>

      {selected !== null || Object.keys(form).length > 0 ? (
        <div role="dialog" aria-modal="true" aria-label={`${selected ? 'Edit' : 'Add'} ${config.singular}`} style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,.55)', display: 'grid', placeItems: 'center', padding: 16 }} onMouseDown={(event) => { if (event.target === event.currentTarget) { setSelected(null); setForm({}); } }}>
          <form className="glass-panel" onSubmit={submit} style={{ width: 'min(900px, 100%)', maxHeight: '92vh', overflowY: 'auto', padding: 22 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 18 }}>
              <h2 style={{ margin: 0, fontFamily: 'var(--serif)' }}>{selected ? 'Edit' : 'Add'} {config.singular}</h2>
              <button type="button" className="button button-quiet" onClick={() => { setSelected(null); setForm({}); }}>Close</button>
            </div>
            {formError && <p role="alert" style={{ color: 'var(--danger-text)' }}>{formError}</p>}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: 14 }}>
              {config.fields.map((field) => <AdminFormField key={field.key} label={field.label} required={field.required} description={field.description}>
                {field.type === 'boolean' ? (
                  <select value={form[field.key] ?? 'false'} onChange={(event) => setForm((current) => ({ ...current, [field.key]: event.target.value }))} style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--field-border)', background: 'var(--field-background)', color: 'var(--cloud)' }}><option value="false">No</option><option value="true">Yes</option></select>
                ) : field.type === 'textarea' || field.type === 'json' ? (
                  <textarea value={form[field.key] ?? ''} onChange={(event) => setForm((current) => ({ ...current, [field.key]: event.target.value }))} required={field.required} rows={field.type === 'json' ? 5 : 3} placeholder={field.type === 'json' ? '[]' : undefined} style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--field-border)', background: 'var(--field-background)', color: 'var(--cloud)', resize: 'vertical' }} />
                ) : (
                  <input type={field.type === 'list' ? 'text' : field.type ?? 'text'} value={form[field.key] ?? ''} onChange={(event) => setForm((current) => ({ ...current, [field.key]: event.target.value }))} required={field.required} min={field.min} max={field.max} step={field.type === 'number' ? 'any' : undefined} placeholder={field.type === 'list' ? 'Comma separated' : undefined} style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--field-border)', background: 'var(--field-background)', color: 'var(--cloud)' }} />
                )}
              </AdminFormField>)}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
              <button type="button" className="button button-quiet" disabled={saving} onClick={() => { setSelected(null); setForm({}); }}>Cancel</button>
              <button type="submit" className="button button-coral" disabled={saving}>{saving ? 'Saving…' : 'Save listing'}</button>
            </div>
          </form>
        </div>
      ) : null}

      <AdminConfirmDialog isOpen={Boolean(dialogItem)} title={`${dialogItem?.active === false ? 'Reactivate' : 'Deactivate'} listing?`} message={`This will ${dialogItem?.active === false ? 'restore' : 'deactivate'} the listing without deleting its record or historical bookings.`} confirmLabel={dialogItem?.active === false ? 'Reactivate' : 'Deactivate'} variant={dialogItem?.active === false ? 'info' : 'warning'} onCancel={() => setDialogItem(null)} onConfirm={() => void changeStatus()} />
    </section>
  );
}
