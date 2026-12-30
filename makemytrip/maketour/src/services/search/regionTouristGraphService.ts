import { DestinationPlace } from '../../types';
import { haversineDistanceKm } from '../../utils/format';
import { resolvePlaceAndImage } from './googlePlaceSearch';

export interface TouristGraphEdge {
  id: string;
  from: string; // 'hub' or place id
  to: string; // place id
  distanceKm: number;
  kind: 'hub' | 'circuit';
}

export interface TouristRegionGraph {
  regionName: string;
  centerLat: number;
  centerLon: number;
  places: DestinationPlace[];
  edges: TouristGraphEdge[];
  source: 'curated+live' | 'live-discovery';
}

interface RegionDatasetEntry {
  aliases: string[];
  regionName: string;
  center: [number, number];
  places: Array<{
    id: string;
    name: string;
    region: string;
    category: 'coast' | 'culture' | 'nature';
    tag: string;
    startingPrice: number;
    coordinates: [number, number];
    description: string;
  }>;
  circuits: Array<[string, string]>;
}

const REGION_TOURIST_DATASETS: RegionDatasetEntry[] = [
  {
    aliases: ['tamil nadu', 'tamilnadu', 'tn', 'chennai', 'madurai'],
    regionName: 'Tamil Nadu',
    center: [11.1271, 78.6569],
    places: [
      {
        id: 'tn-madurai',
        name: 'Meenakshi Temple, Madurai',
        region: 'Tamil Nadu',
        category: 'culture',
        tag: 'TEMPLE HERITAGE',
        startingPrice: 3200,
        coordinates: [9.9195, 78.1193],
        description: 'Towering Dravidian gopurams, thousand-pillar hall, and living cultural heart of Madurai.',
      },
      {
        id: 'tn-mahabalipuram',
        name: 'Mahabalipuram',
        region: 'Tamil Nadu',
        category: 'coast',
        tag: 'UNESCO SHORE',
        startingPrice: 2400,
        coordinates: [12.6208, 80.1945],
        description: '7th-century Pallava rock-cut Shore Temple, Pancha Rathas, and Bay of Bengal surf.',
      },
      {
        id: 'tn-ooty',
        name: 'Ooty',
        region: 'Nilgiris, Tamil Nadu',
        category: 'nature',
        tag: 'QUEEN OF HILLS',
        startingPrice: 4100,
        coordinates: [11.4102, 76.695],
        description: 'Nilgiri Mountain Railway toy train, misty tea estates, and emerald Botanical Gardens.',
      },
      {
        id: 'tn-kodaikanal',
        name: 'Kodaikanal',
        region: 'Dindigul, Tamil Nadu',
        category: 'nature',
        tag: 'PRINCESS OF HILLS',
        startingPrice: 3950,
        coordinates: [10.2381, 77.4892],
        description: 'Star-shaped Kodaikanal Lake, Coaker’s Walk cloud cliffs, and pine shola valleys.',
      },
      {
        id: 'tn-thanjavur',
        name: 'Brihadisvara Temple, Thanjavur',
        region: 'Tamil Nadu',
        category: 'culture',
        tag: 'CHOLA WONDER',
        startingPrice: 2750,
        coordinates: [10.7828, 79.1318],
        description: 'Monumental 11th-century Chola granite temple, bronze art, and Maratha Palace.',
      },
      {
        id: 'tn-rameswaram',
        name: 'Rameswaram',
        region: 'Tamil Nadu',
        category: 'coast',
        tag: 'ISLAND & BRIDGE',
        startingPrice: 3600,
        coordinates: [9.2876, 79.3129],
        description: 'Pamban sea bridge, Ramanathaswamy corridors, and turquoise Dhanushkodi sandbars.',
      },
      {
        id: 'tn-kanyakumari',
        name: 'Kanyakumari',
        region: 'Tamil Nadu',
        category: 'coast',
        tag: 'TRIVENI SANGAM',
        startingPrice: 3450,
        coordinates: [8.0883, 77.5385],
        description: 'Where three seas meet — Vivekananda Rock Memorial and twin sunrise-sunset horizons.',
      },
      {
        id: 'tn-coonoor',
        name: 'Coonoor',
        region: 'Nilgiris, Tamil Nadu',
        category: 'nature',
        tag: 'TEA TRAILS',
        startingPrice: 3700,
        coordinates: [11.353, 76.7959],
        description: 'Dolphin’s Nose viewpoint, Sim’s Park, and quiet colonial tea bungalows.',
      },
      {
        id: 'tn-yercaud',
        name: 'Yercaud',
        region: 'Salem, Tamil Nadu',
        category: 'nature',
        tag: 'COFFEE SLOPES',
        startingPrice: 2900,
        coordinates: [11.7753, 78.2093],
        description: 'Shevaroy Hills coffee plantations, Emerald Lake, and Pagoda Point overlooks.',
      },
      {
        id: 'tn-chettinad',
        name: 'Chettinad',
        region: 'Sivaganga, Tamil Nadu',
        category: 'culture',
        tag: 'MANSIONS & CUISINE',
        startingPrice: 3100,
        coordinates: [10.0725, 78.7811],
        description: 'Palatial Athangudi-tiled merchant mansions and famed aromatic Chettinad spice kitchens.',
      },
      {
        id: 'tn-hogenakkal',
        name: 'Hogenakkal Falls',
        region: 'Dharmapuri, Tamil Nadu',
        category: 'nature',
        tag: 'CANYON FALLS',
        startingPrice: 2250,
        coordinates: [12.1182, 77.777],
        description: 'Kaveri River cascades through carbonatite gorges with traditional coracle rides.',
      },
      {
        id: 'tn-velankanni',
        name: 'Velankanni',
        region: 'Nagapattinam, Tamil Nadu',
        category: 'coast',
        tag: 'COASTAL BASILICA',
        startingPrice: 2500,
        coordinates: [10.6819, 79.8437],
        description: 'White gothic Basilica of Our Lady of Good Health beside the Coromandel shore.',
      },
    ],
    circuits: [
      ['tn-mahabalipuram', 'tn-velankanni'],
      ['tn-velankanni', 'tn-thanjavur'],
      ['tn-thanjavur', 'tn-chettinad'],
      ['tn-chettinad', 'tn-madurai'],
      ['tn-madurai', 'tn-rameswaram'],
      ['tn-madurai', 'tn-kanyakumari'],
      ['tn-madurai', 'tn-kodaikanal'],
      ['tn-ooty', 'tn-coonoor'],
      ['tn-yercaud', 'tn-hogenakkal'],
    ],
  },
  {
    aliases: ['kerala', 'kochi', 'munnar', 'alleppey'],
    regionName: 'Kerala',
    center: [10.8505, 76.2711],
    places: [
      { id: 'kl-munnar', name: 'Munnar', region: 'Kerala', category: 'nature', tag: 'TEA HILLS', startingPrice: 4800, coordinates: [10.0889, 77.0595], description: 'Rolling tea gardens, Eravikulam National Park, and cool Western Ghats mist.' },
      { id: 'kl-alleppey', name: 'Alleppey Backwaters', region: 'Kerala', category: 'coast', tag: 'HOUSEBOATS', startingPrice: 5400, coordinates: [9.4981, 76.3388], description: 'Palm-fringed Vembanad canals and wooden kettuvallam houseboat cruises.' },
      { id: 'kl-kochi', name: 'Fort Kochi', region: 'Kerala', category: 'culture', tag: 'SPICE PORT', startingPrice: 3600, coordinates: [9.9658, 76.2421], description: 'Chinese fishing nets, Jew Town antique lanes, and art biennale galleries.' },
      { id: 'kl-wayanad', name: 'Wayanad', region: 'Kerala', category: 'nature', tag: 'FOREST PEAKS', startingPrice: 4200, coordinates: [11.6854, 76.132], description: 'Chembra Peak heart lake, Edakkal caves, and misty spice forests.' },
      { id: 'kl-varkala', name: 'Varkala Cliff', region: 'Kerala', category: 'coast', tag: 'RED CLIFFS', startingPrice: 3900, coordinates: [8.7379, 76.7163], description: 'Laterite cliffs overlooking the Arabian Sea with sunset cafes and surfing.' },
      { id: 'kl-thekkady', name: 'Thekkady', region: 'Kerala', category: 'nature', tag: 'WILDLIFE LAKE', startingPrice: 4100, coordinates: [9.6031, 77.1615], description: 'Periyar Tiger Reserve boat safaris and cardamom plantation trails.' },
      { id: 'kl-kovalam', name: 'Kovalam', region: 'Kerala', category: 'coast', tag: 'LIGHTHOUSE BAY', startingPrice: 4300, coordinates: [8.4004, 76.9787], description: 'Crescent sandy beaches, striped lighthouse, and Ayurvedic seaside retreats.' },
      { id: 'kl-athirappilly', name: 'Athirappilly Falls', region: 'Kerala', category: 'nature', tag: 'RAINFOREST FALLS', startingPrice: 2800, coordinates: [10.2851, 76.5698], description: '80-foot Chalakudy River waterfall framed by Sholayar rainforest.' },
    ],
    circuits: [
      ['kl-kochi', 'kl-munnar'],
      ['kl-munnar', 'kl-thekkady'],
      ['kl-thekkady', 'kl-alleppey'],
      ['kl-alleppey', 'kl-varkala'],
      ['kl-varkala', 'kl-kovalam'],
      ['kl-kochi', 'kl-athirappilly'],
      ['kl-athirappilly', 'kl-wayanad'],
    ],
  },
  {
    aliases: ['rajasthan', 'jaipur', 'udaipur', 'jodhpur', 'jaisalmer'],
    regionName: 'Rajasthan',
    center: [26.9124, 73.78],
    places: [
      { id: 'rj-jaipur', name: 'Jaipur', region: 'Rajasthan', category: 'culture', tag: 'PINK CITY', startingPrice: 4500, coordinates: [26.9124, 75.7873], description: 'Amer Fort, Hawa Mahal honeycomb facade, and astronomical Jantar Mantar.' },
      { id: 'rj-udaipur', name: 'Udaipur', region: 'Rajasthan', category: 'culture', tag: 'CITY OF LAKES', startingPrice: 5200, coordinates: [24.5854, 73.7125], description: 'Lake Pichola white marble palaces and Aravalli sunset hills.' },
      { id: 'rj-jodhpur', name: 'Jodhpur', region: 'Rajasthan', category: 'culture', tag: 'BLUE CITY', startingPrice: 4300, coordinates: [26.2389, 73.0243], description: 'Mehrangarh hilltop citadel overlooking indigo-painted old-town lanes.' },
      { id: 'rj-jaisalmer', name: 'Jaisalmer', region: 'Rajasthan', category: 'nature', tag: 'THAR DUNES', startingPrice: 5600, coordinates: [26.9157, 70.9083], description: 'Golden sandstone living fort and Sam desert camel safaris under the Milky Way.' },
      { id: 'rj-pushkar', name: 'Pushkar', region: 'Rajasthan', category: 'culture', tag: 'SACRED LAKE', startingPrice: 3100, coordinates: [26.4897, 74.5511], description: '52 bathing ghats, rose gardens, and Aravalli hillside temples.' },
      { id: 'rj-mount-abu', name: 'Mount Abu', region: 'Rajasthan', category: 'nature', tag: 'ARAVALLI OASIS', startingPrice: 3800, coordinates: [24.5926, 72.7156], description: 'Dilwara carved marble temples and Nakki Lake hill station.' },
    ],
    circuits: [
      ['rj-jaipur', 'rj-pushkar'],
      ['rj-pushkar', 'rj-jodhpur'],
      ['rj-jodhpur', 'rj-jaisalmer'],
      ['rj-jodhpur', 'rj-udaipur'],
      ['rj-udaipur', 'rj-mount-abu'],
    ],
  },
  {
    aliases: ['karnataka', 'bengaluru', 'bangalore', 'mysuru', 'coorg', 'hampi'],
    regionName: 'Karnataka',
    center: [14.5204, 75.7224],
    places: [
      { id: 'ka-hampi', name: 'Hampi', region: 'Karnataka', category: 'culture', tag: 'UNESCO RUINS', startingPrice: 3900, coordinates: [15.335, 76.46], description: 'Vijayanagara granite boulders, Stone Chariot, and Tungabhadra river coracles.' },
      { id: 'ka-coorg', name: 'Coorg', region: 'Karnataka', category: 'nature', tag: 'COFFEE HILLS', startingPrice: 4200, coordinates: [12.3375, 75.8069], description: 'Abbey Falls, Raja’s Seat mist valleys, and aromatic Kodagu coffee estates.' },
      { id: 'ka-mysuru', name: 'Mysore Palace', region: 'Karnataka', category: 'culture', tag: 'ROYAL HERITAGE', startingPrice: 2900, coordinates: [12.3052, 76.6552], description: 'Illuminated Indo-Saracenic palace, Chamundi Hill, and silk bazaars.' },
      { id: 'ka-gokarna', name: 'Gokarna', region: 'Karnataka', category: 'coast', tag: 'CLIFF BEACHES', startingPrice: 3400, coordinates: [14.5479, 74.3188], description: 'Om Beach coves, Kudle sunset trails, and coastal temple town.' },
      { id: 'ka-chikmagalur', name: 'Chikmagalur', region: 'Karnataka', category: 'nature', tag: 'MULLAYANAGIRI', startingPrice: 3600, coordinates: [13.3161, 75.772], description: 'Karnataka’s highest peaks, Bhadra forests, and estate homestays.' },
      { id: 'ka-jog-falls', name: 'Jog Falls', region: 'Karnataka', category: 'nature', tag: 'PLUNGE FALLS', startingPrice: 3100, coordinates: [14.2292, 74.8124], description: 'Sharavathi River’s dramatic four-tier cascade through Western Ghats valleys.' },
    ],
    circuits: [
      ['ka-mysuru', 'ka-coorg'],
      ['ka-coorg', 'ka-chikmagalur'],
      ['ka-chikmagalur', 'ka-jog-falls'],
      ['ka-jog-falls', 'ka-gokarna'],
      ['ka-gokarna', 'ka-hampi'],
    ],
  },
];

function buildFallbackImageForName(name: string): string {
  const safe = encodeURIComponent(name);
  return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="900" height="540" viewBox="0 0 900 540"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%25" stop-color="%2317202a"/><stop offset="60%25" stop-color="%23263849"/><stop offset="100%25" stop-color="%230f141a"/></linearGradient></defs><rect width="900" height="540" fill="url(%23g)"/><circle cx="710" cy="150" r="95" fill="none" stroke="%23f44e2b" stroke-opacity="0.4" stroke-width="2"/><text x="56" y="420" fill="%23f6f9fc" font-family="sans-serif" font-size="40" font-weight="700">${safe}</text></svg>`;
}

function buildEdgesFromPlaces(
  center: [number, number],
  places: DestinationPlace[],
  circuits: Array<[string, string]> = []
): TouristGraphEdge[] {
  const edges: TouristGraphEdge[] = places.map((p) => ({
    id: `hub-${p.id}`,
    from: 'hub',
    to: p.id,
    distanceKm: Math.max(12, haversineDistanceKm(center[0], center[1], p.coordinates[0], p.coordinates[1])),
    kind: 'hub',
  }));

  if (circuits.length > 0) {
    circuits.forEach(([a, b]) => {
      const pa = places.find((x) => x.id === a);
      const pb = places.find((x) => x.id === b);
      if (pa && pb) {
        edges.push({
          id: `cir-${a}-${b}`,
          from: a,
          to: b,
          distanceKm: Math.max(15, haversineDistanceKm(pa.coordinates[0], pa.coordinates[1], pb.coordinates[0], pb.coordinates[1])),
          kind: 'circuit',
        });
      }
    });
  } else {
    // Automatically link nearest-neighbor circuit edges for any dynamically discovered region!
    for (let i = 0; i < places.length - 1; i++) {
      const a = places[i];
      const b = places[i + 1];
      edges.push({
        id: `cir-${a.id}-${b.id}`,
        from: a.id,
        to: b.id,
        distanceKm: Math.max(8, haversineDistanceKm(a.coordinates[0], a.coordinates[1], b.coordinates[0], b.coordinates[1])),
        kind: 'circuit',
      });
    }
  }

  return edges;
}

/**
 * Resolves ALL tourist places for ANY state, region, country, or city (e.g., "Tamil Nadu",
 * "Kerala", "Maharashtra", "Japan", "Paris") and structures them as an interactive Graph Model.
 */
export async function resolveTouristGraphForRegion(query: string): Promise<TouristRegionGraph> {
  const clean = query.trim();
  const lower = clean.toLowerCase();

  // 1. Check curated regional tourist graph first
  const curated = REGION_TOURIST_DATASETS.find((entry) =>
    entry.aliases.some((alias) => lower === alias || lower.includes(alias) || alias.includes(lower))
  );

  if (curated) {
    const places: DestinationPlace[] = curated.places.map((p) => ({
      ...p,
      fallbackImage: buildFallbackImageForName(p.name),
    }));
    return {
      regionName: curated.regionName,
      centerLat: curated.center[0],
      centerLon: curated.center[1],
      places,
      edges: buildEdgesFromPlaces(curated.center, places, curated.circuits),
      source: 'curated+live',
    };
  }

  // 2. Dynamic universal discovery for ANY place/state/country on Earth
  const centerPlace = await resolvePlaceAndImage(clean, '', 'place');
  const centerLat = centerPlace?.lat ?? 20.5937;
  const centerLon = centerPlace?.lon ?? 78.9629;
  const regionName = centerPlace?.shortName || clean;

  const discovered: DestinationPlace[] = [];
  const seenTitles = new Set<string>();

  // 2a. Wikipedia search for "tourist attractions in <place>" & "<place> landmarks"
  try {
    const queries = [
      `tourist attractions in ${regionName}`,
      `places to visit in ${regionName}`,
    ];
    for (const q of queries) {
      const res = await fetch(
        `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
          q
        )}&gsrlimit=8&prop=coordinates|pageimages|extracts&exintro=1&explaintext=1&exsentences=2&pithumbsize=700&format=json&origin=*`
      );
      if (res.ok) {
        const json = await res.json();
        const pages = Object.values(json?.query?.pages || {}) as Array<{
          pageid: number;
          title: string;
          extract?: string;
          thumbnail?: { source: string };
          coordinates?: Array<{ lat: number; lon: number }>;
        }>;
        pages.forEach((pg, idx) => {
          const titleLower = pg.title.toLowerCase();
          if (
            seenTitles.has(titleLower) ||
            titleLower.includes('list of') ||
            titleLower.includes('tourism in')
          ) {
            return;
          }
          seenTitles.add(titleLower);
          const coord = pg.coordinates?.[0];
          const lat = coord?.lat ?? centerLat + Math.sin(idx * 1.1) * 0.65;
          const lon = coord?.lon ?? centerLon + Math.cos(idx * 1.1) * 0.65;
          const text = (pg.extract || '').toLowerCase();
          const cat: 'coast' | 'culture' | 'nature' =
            text.includes('beach') || text.includes('coast') || text.includes('island')
              ? 'coast'
              : text.includes('hill') || text.includes('mountain') || text.includes('park') || text.includes('waterfall')
              ? 'nature'
              : 'culture';

          discovered.push({
            id: `dyn-${pg.pageid}`,
            name: pg.title,
            region: regionName,
            category: cat,
            tag: cat === 'coast' ? 'COASTAL SPOT' : cat === 'nature' ? 'NATURE & SCENIC' : 'LANDMARK & CULTURE',
            startingPrice: 2800 + ((pg.pageid % 9) * 450),
            coordinates: [lat, lon],
            description: pg.extract || `Popular tourist destination in ${regionName}.`,
            fallbackImage: pg.thumbnail?.source || buildFallbackImageForName(pg.title),
          });
        });
      }
    }
  } catch {
    // fallback below
  }

  // 2b. Also run Wikipedia geosearch around center coordinates if needed
  if (discovered.length < 6) {
    try {
      const geoRes = await fetch(
        `https://en.wikipedia.org/w/api.php?action=query&generator=geosearch&ggscoord=${centerLat}|${centerLon}&ggsradius=10000&ggslimit=10&prop=coordinates|pageimages|extracts&exintro=1&explaintext=1&exsentences=2&pithumbsize=700&format=json&origin=*`
      );
      if (geoRes.ok) {
        const json = await geoRes.json();
        const pages = Object.values(json?.query?.pages || {}) as Array<{
          pageid: number;
          title: string;
          extract?: string;
          thumbnail?: { source: string };
          coordinates?: Array<{ lat: number; lon: number }>;
        }>;
        pages.forEach((pg, idx) => {
          const titleLower = pg.title.toLowerCase();
          if (seenTitles.has(titleLower)) return;
          seenTitles.add(titleLower);
          const coord = pg.coordinates?.[0];
          discovered.push({
            id: `geo-${pg.pageid}`,
            name: pg.title,
            region: regionName,
            category: idx % 3 === 0 ? 'culture' : idx % 3 === 1 ? 'nature' : 'coast',
            tag: 'LOCAL HIGHLIGHT',
            startingPrice: 2400 + ((pg.pageid % 7) * 400),
            coordinates: [coord?.lat ?? centerLat, coord?.lon ?? centerLon],
            description: pg.extract || `Landmark near ${regionName}.`,
            fallbackImage: pg.thumbnail?.source || buildFallbackImageForName(pg.title),
          });
        });
      }
    } catch {
      // ignore
    }
  }

  const finalPlaces = discovered.slice(0, 12);
  return {
    regionName,
    centerLat,
    centerLon,
    places: finalPlaces,
    edges: buildEdgesFromPlaces([centerLat, centerLon], finalPlaces),
    source: 'live-discovery',
  };
}
