import type { ICON_CHOICES } from './categories';

/** Spoken names for the icon picker buttons. */
export const ICON_LABEL: Record<(typeof ICON_CHOICES)[number], string> = {
  plane: 'Plane',
  train: 'Train',
  bus: 'Bus',
  car: 'Car',
  taxi: 'Taxi',
  auto: 'Auto-rickshaw',
  bike: 'Scooter',
  fuel: 'Fuel',
  parking: 'Parking',
  boat: 'Boat',
  gift: 'Gift',
  health: 'Health',
  camera: 'Camera',
  coffee: 'Coffee',
  phone: 'Phone',
  receipt: 'Receipt',
};
