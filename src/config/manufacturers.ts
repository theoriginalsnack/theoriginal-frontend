import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

/** A unit that makes our cashews, shown on /manufacturers. Edited in Admin → Manufacturers. */
export interface Manufacturer {
  id: string;
  name: string;
  address: string;
  fssai: string;
  gstin: string | null;
  /** Optional, as typed by the owner. */
  batchCode: string | null;
}

export const useManufacturers = () =>
  useQuery({ queryKey: ['manufacturers'], queryFn: () => api<Manufacturer[]>('/manufacturers'), staleTime: 60_000 });

/** Shown only if the server can't be reached: this address is printed on packs, so the page must never be blank. */
export const PRINTED_ON_PACKS: Manufacturer[] = [
  {
    id: 'accoladz',
    name: 'Accoladz Cashew Industries',
    address: '15-1-68, Maruthi Nagar, Palasa, Srikakulam District, Andhra Pradesh - 532221',
    fssai: '10123999000261',
    gstin: '37ABCFA6766A1ZM',
    batchCode: null,
  },
];
