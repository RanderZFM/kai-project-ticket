export interface Station {
  code: 'GMR' | 'CN' | 'SMT' | 'SBI';
  name: string;
  city: string;
  label: string;
}

export const STATIONS: Station[] = [
  {
    code: 'GMR',
    name: 'Gambir',
    city: 'Jakarta Pusat',
    label: 'Gambir (GMR)',
  },
  {
    code: 'CN',
    name: 'Cirebon',
    city: 'Cirebon',
    label: 'Cirebon (CN)',
  },
  {
    code: 'SMT',
    name: 'Semarang Tawang',
    city: 'Semarang',
    label: 'Semarang Tawang (SMT)',
  },
  {
    code: 'SBI',
    name: 'Surabaya Pasarturi',
    city: 'Surabaya',
    label: 'Surabaya Pasarturi (SBI)',
  },
];

export interface SegmentInfo {
  duration: string;
  fare: number;
  departureTime: string;
}

const SEGMENT_MAP: Record<string, { duration: string; fare: number }> = {
  'GMR-CN': { duration: '2j 50m', fare: 350000 },
  'CN-GMR': { duration: '2j 50m', fare: 350000 },
  'GMR-SMT': { duration: '5j 30m', fare: 550000 },
  'SMT-GMR': { duration: '5j 30m', fare: 550000 },
  'GMR-SBI': { duration: '8j 05m', fare: 750000 },
  'SBI-GMR': { duration: '8j 05m', fare: 750000 },
  'CN-SMT': { duration: '2j 40m', fare: 320000 },
  'SMT-CN': { duration: '2j 40m', fare: 320000 },
  'CN-SBI': { duration: '5j 15m', fare: 580000 },
  'SBI-CN': { duration: '5j 15m', fare: 580000 },
  'SMT-SBI': { duration: '2j 35m', fare: 340000 },
  'SBI-SMT': { duration: '2j 35m', fare: 340000 },
};

export function extractStationCode(stationLabel: string): Station['code'] {
  const match = stationLabel.match(/\(([A-Z]+)\)/);
  if (match && (match[1] === 'GMR' || match[1] === 'CN' || match[1] === 'SMT' || match[1] === 'SBI')) {
    return match[1];
  }
  return 'GMR';
}

export function getSegmentInfo(originLabel: string, destinationLabel: string): SegmentInfo {
  const originCode = extractStationCode(originLabel);
  const destCode = extractStationCode(destinationLabel);
  const key = `${originCode}-${destCode}`;
  const found = SEGMENT_MAP[key] ?? { duration: '8j 05m', fare: 750000 };
  return {
    ...found,
    departureTime: '08.30 WIB',
  };
}

export function formatRupiah(amount: number): string {
  return 'Rp ' + amount.toLocaleString('id-ID');
}

const INDONESIAN_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const INDONESIAN_DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export function parseIndonesianDate(dateStr: string): Date {
  const parts = dateStr.trim().split(/\s+/);
  if (parts.length === 3) {
    const day = parseInt(parts[0], 10);
    const monthIdx = INDONESIAN_MONTHS.findIndex(
      (m) => m.toLowerCase() === parts[1].toLowerCase()
    );
    const year = parseInt(parts[2], 10);
    if (!Number.isNaN(day) && monthIdx >= 0 && !Number.isNaN(year)) {
      return new Date(year, monthIdx, day);
    }
  }
  return new Date(2025, 10, 15);
}

export function formatShortDate(date: Date): string {
  const d = date.getDate();
  const m = INDONESIAN_MONTHS[date.getMonth()];
  const y = date.getFullYear();
  return `${d} ${m} ${y}`;
}

export function formatDateWithDay(dateStr: string): string {
  const date = parseIndonesianDate(dateStr);
  const dayName = INDONESIAN_DAYS[date.getDay()];
  return `${dayName}, ${dateStr}`;
}

export function formatTransactionDateStamp(dateStr: string): string {
  const d = parseIndonesianDate(dateStr);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}${mm}${dd}`;
}

export function generateBookingCode(prevCode?: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let next = '';
  do {
    const a = Math.floor(Math.random() * 9) + 1;
    const b = Math.floor(Math.random() * 9) + 1;
    const c = chars[Math.floor(Math.random() * chars.length)];
    next = `KAI${a}${b}${c}`;
  } while (next === prevCode);
  return next;
}

export type CarriageName = 'Gerbong 1' | 'Gerbong 2' | 'Gerbong 3';

export const CARRIAGES: CarriageName[] = ['Gerbong 1', 'Gerbong 2', 'Gerbong 3'];

export interface SeatSelection {
  carriage: CarriageName;
  seatId: string;
}

const OCCUPIED_SEATS: Record<CarriageName, readonly string[]> = {
  'Gerbong 1': ['1E', '2E', '3E', '4E', '5E', '6E'],
  'Gerbong 2': ['1A', '1B', '3C', '4D', '6A'],
  'Gerbong 3': ['2B', '2C', '5E', '6E'],
};

export function isSeatOccupied({ carriage, seatId }: SeatSelection): boolean {
  return OCCUPIED_SEATS[carriage].includes(seatId);
}

export function isSameSeat(first: SeatSelection, second: SeatSelection): boolean {
  return first.carriage === second.carriage && first.seatId === second.seatId;
}

export function toggleSeatSelection(
  selectedSeats: SeatSelection[],
  seat: SeatSelection,
  passengers: number,
): SeatSelection[] {
  if (isSeatOccupied(seat)) return selectedSeats;
  if (selectedSeats.some((selected) => isSameSeat(selected, seat))) {
    return selectedSeats.filter((selected) => !isSameSeat(selected, seat));
  }
  if (passengers === 1) return [seat];
  return selectedSeats.length < passengers ? [...selectedSeats, seat] : selectedSeats;
}

export function groupSeatsByCarriage(selectedSeats: SeatSelection[]) {
  return CARRIAGES.flatMap((carriage) => {
    const seats = selectedSeats.filter((seat) => seat.carriage === carriage);
    return seats.length ? [{ carriage, seatIds: seats.map((seat) => seat.seatId) }] : [];
  });
}

export type PaymentMethodName =
  | 'Kartu Debit / Kredit'
  | 'Transfer Bank'
  | 'E-Wallet'
  | 'QRIS'
  | 'Minimarket';

export interface BookingState {
  step: 1 | 2 | 3 | 4;
  origin: string;
  destination: string;
  date: string;
  passengers: number;
  activeCarriage: CarriageName;
  selectedSeats: SeatSelection[];
  paymentMethod: PaymentMethodName;
  bookingCode: string;
  transactionSuffix: string;
}

export const INITIAL_BOOKING_STATE: BookingState = {
  step: 1,
  origin: 'Gambir (GMR)',
  destination: 'Surabaya Pasarturi (SBI)',
  date: '15 Nov 2025',
  passengers: 1,
  activeCarriage: 'Gerbong 1',
  selectedSeats: [{ carriage: 'Gerbong 1', seatId: '5B' }],
  paymentMethod: 'Kartu Debit / Kredit',
  bookingCode: 'KAI92X',
  transactionSuffix: '8842',
};
