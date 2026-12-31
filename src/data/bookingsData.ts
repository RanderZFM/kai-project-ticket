import { parseIndonesianDate } from './kaiData';

export type BookingStatus = 'active' | 'pending' | 'completed' | 'cancelled';

export type OrderStatusFilter = 'all' | BookingStatus;

export type OrderSortOption = 'newest' | 'nearest_departure' | 'highest_total';

export interface SavedBooking {
  id: string;
  bookingCode: string;
  trxId: string;
  status: BookingStatus;
  trainName: string;
  className: string;
  origin: string;
  originCode: string;
  destination: string;
  destinationCode: string;
  departureDate: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  passengers: number;
  carriage: string;
  seats: string[];
  passengerName: string;
  passengerNik: string;
  paymentMethod: string;
  ticketPrice: number;
  serviceFee: number;
  totalPrice: number;
  isCheckedIn: boolean;
  expiresAt: number | null;
  cancelReason: string | null;
  refundAmount: number | null;
  createdAt: number;
  paidAt?: number | null;
}

export const BOOKINGS_STORAGE_KEY = 'tiketkai_bookings_v1';

export function createSeedBookings(now = Date.now()): SavedBooking[] {
  return [
    {
      id: 'bk-kai92x',
      bookingCode: 'KAI92X',
      trxId: 'TRX-20251115-8842',
      status: 'active',
      trainName: 'KA Anggrek',
      className: 'Eksekutif (AA)',
      origin: 'Gambir',
      originCode: 'GMR',
      destination: 'Surabaya Pasarturi',
      destinationCode: 'SBI',
      departureDate: 'Sab, 15 Nov 2025',
      departureTime: '08.30',
      arrivalTime: '16.35',
      duration: '8j 05m',
      passengers: 1,
      carriage: 'Gerbong 1',
      seats: ['5B'],
      passengerName: 'Fathur Syarif',
      passengerNik: '32************01',
      paymentMethod: 'QRIS',
      ticketPrice: 745000,
      serviceFee: 5000,
      totalPrice: 750000,
      isCheckedIn: false,
      expiresAt: null,
      cancelReason: null,
      refundAmount: null,
      createdAt: now - 1000 * 60 * 60 * 2,
    },
    {
      id: 'bk-kai74p',
      bookingCode: 'KAI74P',
      trxId: 'TRX-20251123-4190',
      status: 'pending',
      trainName: 'KA Anggrek',
      className: 'Eksekutif (AA)',
      origin: 'Gambir',
      originCode: 'GMR',
      destination: 'Semarang Tawang',
      destinationCode: 'SMT',
      departureDate: 'Min, 23 Nov 2025',
      departureTime: '08.30',
      arrivalTime: '14.00',
      duration: '5j 30m',
      passengers: 1,
      carriage: 'Gerbong 2',
      seats: ['3A'],
      passengerName: 'Fathur Syarif',
      passengerNik: '32************01',
      paymentMethod: 'Transfer Bank (BCA)',
      ticketPrice: 545000,
      serviceFee: 5000,
      totalPrice: 550000,
      isCheckedIn: false,
      expiresAt: now + 15 * 60 * 1000,
      cancelReason: null,
      refundAmount: null,
      createdAt: now - 1000 * 60 * 10,
    },
    {
      id: 'bk-kai51m',
      bookingCode: 'KAI51M',
      trxId: 'TRX-20251103-6612',
      status: 'completed',
      trainName: 'KA Anggrek',
      className: 'Eksekutif (AA)',
      origin: 'Surabaya Pasarturi',
      originCode: 'SBI',
      destination: 'Semarang Tawang',
      destinationCode: 'SMT',
      departureDate: 'Sen, 03 Nov 2025',
      departureTime: '09.10',
      arrivalTime: '11.45',
      duration: '2j 35m',
      passengers: 1,
      carriage: 'Gerbong 1',
      seats: ['2A'],
      passengerName: 'Fathur Syarif',
      passengerNik: '32************01',
      paymentMethod: 'E-Wallet (GoPay)',
      ticketPrice: 335000,
      serviceFee: 5000,
      totalPrice: 340000,
      isCheckedIn: true,
      expiresAt: null,
      cancelReason: null,
      refundAmount: null,
      createdAt: now - 1000 * 60 * 60 * 24 * 12,
    },
    {
      id: 'bk-kai18r',
      bookingCode: 'KAI18R',
      trxId: 'TRX-20251029-3027',
      status: 'cancelled',
      trainName: 'KA Anggrek',
      className: 'Eksekutif (AA)',
      origin: 'Cirebon',
      originCode: 'CN',
      destination: 'Surabaya Pasarturi',
      destinationCode: 'SBI',
      departureDate: 'Rab, 29 Okt 2025',
      departureTime: '11.20',
      arrivalTime: '16.35',
      duration: '5j 15m',
      passengers: 1,
      carriage: 'Gerbong 3',
      seats: ['4F'],
      passengerName: 'Fathur Syarif',
      passengerNik: '32************01',
      paymentMethod: 'Kartu Debit / Kredit',
      ticketPrice: 575000,
      serviceFee: 5000,
      totalPrice: 580000,
      isCheckedIn: false,
      expiresAt: null,
      cancelReason: 'Perubahan rencana perjalanan',
      refundAmount: 431250,
      createdAt: now - 1000 * 60 * 60 * 24 * 17,
    },
  ];
}

export function loadBookings(): SavedBooking[] {
  try {
    const raw = window.localStorage.getItem(BOOKINGS_STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedBookings();
      saveBookings(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as SavedBooking[];
    }
    const seeded = createSeedBookings();
    saveBookings(seeded);
    return seeded;
  } catch {
    return createSeedBookings();
  }
}

export function saveBookings(bookings: SavedBooking[]): void {
  try {
    window.localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(bookings));
  } catch {
    // Ignore storage quota or privacy mode errors gracefully
  }
}

export function computeArrivalTime(departureTime: string, duration: string): string {
  const depMatch = departureTime.match(/(\d{1,2})[.:](\d{2})/);
  const durMatch = duration.match(/(\d+)j\s*(\d+)m/);
  if (!depMatch || !durMatch) return '16.35';
  const depMinutes = parseInt(depMatch[1], 10) * 60 + parseInt(depMatch[2], 10);
  const durMinutes = parseInt(durMatch[1], 10) * 60 + parseInt(durMatch[2], 10);
  const totalMinutes = (depMinutes + durMinutes) % (24 * 60);
  const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const mm = String(totalMinutes % 60).padStart(2, '0');
  return `${hh}.${mm}`;
}

export function parseDepartureTimestamp(booking: SavedBooking): number {
  const datePart = booking.departureDate.includes(',')
    ? booking.departureDate.split(',')[1].trim()
    : booking.departureDate.trim();
  const date = parseIndonesianDate(datePart);
  const timeMatch = booking.departureTime.match(/(\d{1,2})[.:](\d{2})/);
  if (timeMatch) {
    date.setHours(parseInt(timeMatch[1], 10), parseInt(timeMatch[2], 10), 0, 0);
  }
  return date.getTime();
}
