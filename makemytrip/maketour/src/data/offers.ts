import { OfferItem } from '../types';

export const OFFERS_DATA: OfferItem[] = [
  {
    id: 'offer-skyfirst',
    code: 'SKYFIRST',
    eyebrow: 'For the long way round',
    title: 'Save 12% on domestic & global flights.',
    description: 'Apply at checkout for instant Rupee savings on live SKY, AI & Indigo routes.',
    discountPercent: 12,
    category: 'flight',
  },
  {
    id: 'offer-staysoft',
    code: 'STAYSOFT',
    eyebrow: 'Stay awhile',
    title: '15% off boutique stays & lake pavilions.',
    description: 'Unlock lower nightly ₹ tariffs across coastal villas and heritage stays.',
    discountPercent: 15,
    category: 'hotel',
  },
  {
    id: 'offer-orbit20',
    code: 'ORBIT20',
    eyebrow: 'All-India & Global Pass',
    title: '10% off rail, coaches, cabs & escapes.',
    description: 'Works across Vande Bharat rail, panoramic coaches, EV cabs, and curated packages.',
    discountPercent: 10,
    category: 'all',
  },
];
