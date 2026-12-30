export * from './index';

export type ThreeSceneMode =
  | 'hero'
  | 'flights'
  | 'trains'
  | 'hotels'
  | 'buses'
  | 'cabs'
  | 'globe';

export interface SearchQueryPayload {
  kind: 'flight' | 'hotel' | 'train' | 'bus' | 'cab' | 'holiday';
  from: string;
  to: string;
  date: string;
  checkout?: string;
  travellers: number;
  cabinOrClass?: string;
}
