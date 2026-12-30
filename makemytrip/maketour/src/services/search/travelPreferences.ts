export type TravelInterest = 'coast' | 'culture' | 'nature';

export interface TravelProfile {
  nativePlace: string;
  interests: TravelInterest[];
  country?: string;
  coordinates?: [number, number];
}

export interface SearchHistoryItem {
  from: string;
  to: string;
  mode: string;
  date: string;
  checkout?: string;
}

const PROFILE_KEY = 'makemytrip_travel_profile';
const SEARCH_HISTORY_KEY = 'makemytrip_search_history';

export function loadTravelProfile(): TravelProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const profile = parsed as Partial<TravelProfile>;
        return {
          nativePlace: typeof profile.nativePlace === 'string' ? profile.nativePlace : '',
          interests: Array.isArray(profile.interests)
            ? profile.interests.filter(
                (interest): interest is TravelInterest =>
                  interest === 'coast' || interest === 'culture' || interest === 'nature'
              )
            : ['culture', 'nature'],
          country: typeof profile.country === 'string' ? profile.country : undefined,
          coordinates:
            Array.isArray(profile.coordinates) &&
            profile.coordinates.length === 2 &&
            profile.coordinates.every((coordinate) => typeof coordinate === 'number')
              ? [profile.coordinates[0], profile.coordinates[1]]
              : undefined,
        };
      }
    }
  } catch {
    // Keep a usable profile when browser storage is unavailable or malformed.
  }
  return { nativePlace: '', interests: ['culture', 'nature'] };
}

export function saveTravelProfile(profile: TravelProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Preferences remain available for the current page session.
  }
}

export function loadSearchHistory(): SearchHistoryItem[] {
  try {
    const raw = localStorage.getItem(SEARCH_HISTORY_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed
          .filter(
            (item): item is SearchHistoryItem =>
              !!item &&
              typeof item.from === 'string' &&
              typeof item.to === 'string' &&
              typeof item.mode === 'string' &&
              typeof item.date === 'string'
          )
          .slice(0, 6)
      : [];
  } catch {
    return [];
  }
}

export function saveSearchHistoryItem(item: SearchHistoryItem): SearchHistoryItem[] {
  const history = [
    item,
    ...loadSearchHistory().filter(
      (saved) =>
        saved.from.toLowerCase() !== item.from.toLowerCase() ||
        saved.to.toLowerCase() !== item.to.toLowerCase() ||
        saved.mode !== item.mode
    ),
  ].slice(0, 6);
  try {
    localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(history));
  } catch {
    // Keep the search working if browser storage is unavailable.
  }
  return history;
}

export function getCurrentCurrency(): string {
  const profile = loadTravelProfile();
  const country = (profile.country || '').toLowerCase();
  const countryCurrencies: Record<string, string> = {
    india: 'INR',
    'united states': 'USD',
    'united states of america': 'USD',
    canada: 'CAD',
    'united kingdom': 'GBP',
    australia: 'AUD',
    japan: 'JPY',
    china: 'CNY',
    singapore: 'SGD',
    'united arab emirates': 'AED',
    france: 'EUR',
    germany: 'EUR',
    italy: 'EUR',
    portugal: 'EUR',
    spain: 'EUR',
    netherlands: 'EUR',
    'new zealand': 'NZD',
    switzerland: 'CHF',
    thailand: 'THB',
    indonesia: 'IDR',
    malaysia: 'MYR',
    mexico: 'MXN',
    brazil: 'BRL',
    turkey: 'TRY',
    'south korea': 'KRW',
    'saudi arabia': 'SAR',
    'south africa': 'ZAR',
    norway: 'NOK',
    sweden: 'SEK',
    denmark: 'DKK',
    poland: 'PLN',
    russia: 'RUB',
    bangladesh: 'BDT',
    'sri lanka': 'LKR',
    pakistan: 'PKR',
    nepal: 'NPR',
  };
  if (countryCurrencies[country]) return countryCurrencies[country];

  const locale = typeof navigator === 'undefined' ? 'en-US' : navigator.language;
  const region = locale.match(/-([A-Za-z]{2})(?:-|$)/)?.[1]?.toUpperCase() || 'US';
  const regionCurrencies: Record<string, string> = {
    IN: 'INR',
    GB: 'GBP',
    CA: 'CAD',
    AU: 'AUD',
    JP: 'JPY',
    CN: 'CNY',
    SG: 'SGD',
    AE: 'AED',
    FR: 'EUR',
    DE: 'EUR',
    IT: 'EUR',
    PT: 'EUR',
    ES: 'EUR',
    NL: 'EUR',
    NZ: 'NZD',
    CH: 'CHF',
    TH: 'THB',
    ID: 'IDR',
    MY: 'MYR',
    MX: 'MXN',
    BR: 'BRL',
    TR: 'TRY',
    KR: 'KRW',
    SA: 'SAR',
    ZA: 'ZAR',
    NO: 'NOK',
    SE: 'SEK',
    DK: 'DKK',
    PL: 'PLN',
    RU: 'RUB',
    BD: 'BDT',
    LK: 'LKR',
    PK: 'PKR',
    NP: 'NPR',
  };
  return regionCurrencies[region] || 'USD';
}
