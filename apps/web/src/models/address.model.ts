import { serverFetch } from './api';

export interface AddressRecord {
  id: string; label: string; street: string; suburb: string;
  city: string; province: string; postalCode: string; country: string;
  isDefault: boolean; lat: string | null; lng: string | null;
}

export const SA_PROVINCES = [
  { code: 'GP', name: 'Gauteng' }, { code: 'WC', name: 'Western Cape' },
  { code: 'KZN', name: 'KwaZulu-Natal' }, { code: 'EC', name: 'Eastern Cape' },
  { code: 'LP', name: 'Limpopo' }, { code: 'MP', name: 'Mpumalanga' },
  { code: 'NW', name: 'North West' }, { code: 'FS', name: 'Free State' },
  { code: 'NC', name: 'Northern Cape' },
];

export async function fetchAddresses() {
  return serverFetch<AddressRecord[]>('/api/v1/customers/me/addresses');
}
