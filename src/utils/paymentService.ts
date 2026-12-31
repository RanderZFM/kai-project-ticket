import type { SavedBooking } from '../data/bookingsData';

export const PAYMENT_WINDOW_MS = 15 * 60 * 1000;

export const EXPIRED_PAYMENT_REASON = 'Batas waktu pembayaran habis';

export const ACTIVE_ORDER_STORAGE_KEY = 'tiketkai_active_order_v1';

export type PaymentVerificationOutcome =
  | 'paid'
  | 'pending'
  | 'expired'
  | 'unchanged';

export interface PaymentVerificationResult {
  booking: SavedBooking;
  outcome: PaymentVerificationOutcome;
}

export function isPaymentExpired(
  booking: SavedBooking,
  now: number = Date.now()
): boolean {
  return (
    booking.status === 'pending' &&
    booking.expiresAt !== null &&
    now >= booking.expiresAt
  );
}

/**
 * Guard transisi: hanya booking pending yang bisa dibatalkan karena kedaluwarsa.
 * `force` dipakai oleh tombol simulasi waktu habis.
 */
export function expirePendingBooking(
  booking: SavedBooking,
  now: number = Date.now(),
  force = false
): SavedBooking {
  if (booking.status !== 'pending') return booking;
  if (!force && !isPaymentExpired(booking, now)) return booking;

  return {
    ...booking,
    status: 'cancelled',
    paidAt: null,
    isCheckedIn: false,
    cancelReason: EXPIRED_PAYMENT_REASON,
    refundAmount: 0,
  };
}

/**
 * Guard transisi:
 * - pending -> active hanya jika belum kedaluwarsa dan flag pembayaran true
 * - pending -> cancelled jika waktu habis (flag lunas diabaikan)
 * - cancelled/completed/active tidak pernah kembali ke pending atau aktif ulang
 */
export function verifyPaymentStatus(
  booking: SavedBooking,
  simulatedPaidFlag = false,
  now: number = Date.now()
): PaymentVerificationResult {
  if (booking.status !== 'pending') {
    return { booking, outcome: 'unchanged' };
  }

  if (isPaymentExpired(booking, now)) {
    return {
      booking: expirePendingBooking(booking, now),
      outcome: 'expired',
    };
  }

  if (!simulatedPaidFlag) {
    return { booking, outcome: 'pending' };
  }

  // Integration point: ganti ke GET /api/payments/:orderId saat memakai gateway asli
  return {
    booking: {
      ...booking,
      status: 'active',
      paidAt: now,
      isCheckedIn: false,
      expiresAt: null,
      cancelReason: null,
      refundAmount: null,
    },
    outcome: 'paid',
  };
}

export function loadActiveOrderId(): string | null {
  try {
    return window.sessionStorage.getItem(ACTIVE_ORDER_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function saveActiveOrderId(bookingId: string | null): void {
  try {
    if (bookingId) {
      window.sessionStorage.setItem(ACTIVE_ORDER_STORAGE_KEY, bookingId);
    } else {
      window.sessionStorage.removeItem(ACTIVE_ORDER_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota or privacy mode errors gracefully
  }
}
