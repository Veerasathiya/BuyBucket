import type { Address, AddressInput, DeliveryEstimate } from '@/types';

import { http } from './api/client';
import { ENDPOINTS } from './api/endpoints';

export const addressService = {
  getAddresses: () => http.get<Address[]>(ENDPOINTS.addresses.list),
  createAddress: (input: AddressInput) => http.post<Address>(ENDPOINTS.addresses.list, input),
  updateAddress: (id: string, input: AddressInput) => http.put<Address>(ENDPOINTS.addresses.detail(id), input),
  deleteAddress: (id: string) => http.delete<{ success: true }>(ENDPOINTS.addresses.detail(id)),
  makeDefault: (id: string) => http.post<Address[]>(ENDPOINTS.addresses.makeDefault(id)),
  estimateDelivery: (pincode: string) =>
    http.get<DeliveryEstimate>(ENDPOINTS.delivery.estimate, { params: { pincode } }),
};
