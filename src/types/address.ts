export type AddressType = 'home' | 'work' | 'other';

export interface Address {
  id: string;
  fullName: string;
  phone: string;
  pincode: string;
  /** Flat, house no., building. */
  line1: string;
  /** Area, street, sector. */
  line2: string;
  landmark?: string;
  city: string;
  state: string;
  type: AddressType;
  isDefault: boolean;
}

export type AddressInput = Omit<Address, 'id'>;

export interface DeliveryEstimate {
  pincode: string;
  serviceable: boolean;
  city?: string;
  state?: string;
  /** Business days for standard delivery. */
  estimatedDays: number;
  codAvailable: boolean;
}
