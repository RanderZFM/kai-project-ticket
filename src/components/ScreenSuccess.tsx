import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Info,
  Lock,
} from 'lucide-react';
import {
  PaymentMethodName,
  SeatSelection,
  extractStationCode,
  formatDateWithDay,
  formatRupiah,
  formatTransactionDateStamp,
  getSegmentInfo,
  groupSeatsByCarriage,
} from '../data/kaiData';
import { SavedBooking } from '../data/bookingsData';
import { PaymentVerificationOutcome } from '../utils/paymentService';
import qrisPaymentImg from '../assets/qris-payment.png';

const ALIGNMENT_CENTERS: ReadonlyArray<[number, number]> = [
  [22, 22],
  [22, 14],
  [14, 22],
];

function BoardingQrCode({ value }: { value: string }) {
  const gridSize = 29;

  // Deterministic FNV-1a seed so the 29x29 matrix updates with the ticket payload
  let seed = 2166136261;
  for (let i = 0; i < value.length; i++) {
    seed ^= value.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }

  const isFinderZone = (r: number, c: number) =>
    (r < 8 && c < 8) ||
    (r < 8 && c >= gridSize - 8) ||
    (r >= gridSize - 8 && c < 8);

  const getFinderFill = (
    r: number,
    c: number,
    baseR: number,
    baseC: number
  ): string | null => {
    const lr = r - baseR;
    const lc = c - baseC;
    if (lr < 0 || lr > 6 || lc < 0 || lc > 6) return null;
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return '#1E2E68';
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return '#111827';
    return null;
  };

  const getAlignmentCell = (
    r: number,
    c: number
  ): { inZone: boolean; fill: string | null } => {
    for (const [cr, cc] of ALIGNMENT_CENTERS) {
      const dr = Math.abs(r - cr);
      const dc = Math.abs(c - cc);
      if (dr <= 2 && dc <= 2) {
        if (dr === 2 || dc === 2) return { inZone: true, fill: '#1E2E68' };
        if (dr === 0 && dc === 0) return { inZone: true, fill: '#111827' };
        return { inZone: true, fill: null };
      }
    }
    return { inZone: false, fill: null };
  };

  const isCenterBadgeZone = (r: number, c: number) =>
    r >= 11 && r <= 17 && c >= 11 && c <= 17;

  const modules: Array<{ r: number; c: number; fill: string }> = [];

  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (isCenterBadgeZone(r, c)) continue;

      if (isFinderZone(r, c)) {
        const fill =
          getFinderFill(r, c, 0, 0) ??
          getFinderFill(r, c, 0, gridSize - 7) ??
          getFinderFill(r, c, gridSize - 7, 0);
        if (fill) modules.push({ r, c, fill });
        continue;
      }

      if (r === 6 || c === 6) {
        if ((r + c) % 2 === 0) {
          modules.push({ r, c, fill: '#1E2E68' });
        }
        continue;
      }

      const align = getAlignmentCell(r, c);
      if (align.inZone) {
        if (align.fill) modules.push({ r, c, fill: align.fill });
        continue;
      }

      // High-density deterministic data bit (~54% fill) mixing Deep Blue and Black
      let h = seed ^ Math.imul(r + 13, 374761393) ^ Math.imul(c + 29, 668265263);
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      h = h ^ (h >>> 16);

      if ((h & 0xff) < 138) {
        const fill = ((h >>> 8) & 3) === 0 ? '#111827' : '#1E2E68';
        modules.push({ r, c, fill });
      }
    }
  }

  return (
    <svg
      width={140}
      height={140}
      viewBox={`0 0 ${gridSize} ${gridSize}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={`Boarding QR Code ${value}`}
      className="block w-[140px] h-[140px]"
    >
      <rect width={gridSize} height={gridSize} fill="#FFFFFF" />
      <g shapeRendering="crispEdges">
        {modules.map(({ r, c, fill }) => (
          <rect
            key={`${r}-${c}`}
            x={c}
            y={r}
            width={1}
            height={1}
            fill={fill}
          />
        ))}
      </g>

      {/* Centered KAI Emblem Badge */}
      <rect
        x={10.8}
        y={10.8}
        width={7.4}
        height={7.4}
        rx={1.4}
        fill="#FFFFFF"
      />
      <rect
        x={11.45}
        y={11.45}
        width={6.1}
        height={6.1}
        rx={1}
        fill="#FFFFFF"
        stroke="#1E2E68"
        strokeWidth={0.45}
      />
      <text
        x={14.5}
        y={15.1}
        textAnchor="middle"
        fill="#1E2E68"
        fontSize="2.55"
        fontWeight="800"
        fontFamily="Plus Jakarta Sans, sans-serif"
        letterSpacing="0.12"
      >
        KAI
      </text>
      <rect
        x={12.4}
        y={15.85}
        width={4.2}
        height={0.55}
        rx={0.25}
        fill="#F15A24"
      />
    </svg>
  );
}

const BANK_VA_NUMBERS: Record<'BCA' | 'BNI' | 'BRI' | 'Mandiri', string> = {
  BCA: '8801 0812 9920 4412',
  BNI: '8277 0812 9920 4412',
  BRI: '1288 0812 9920 4412',
  Mandiri: '8902 0812 9920 4412',
};

const MINIMARKET_CODES: Record<'Indomaret' | 'Alfamart', string> = {
  Indomaret: 'KAI-8829-1105',
  Alfamart: 'KAI-7741-1105',
};

function formatWibTime(timestamp: number): string {
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jakarta',
  })
    .format(new Date(timestamp))
    .replace(':', '.');
}

interface ScreenSuccessProps {
  savedBooking: SavedBooking;
  origin: string;
  destination: string;
  date: string;
  passengers: number;
  selectedSeats: SeatSelection[];
  paymentMethod: PaymentMethodName;
  bookingCode: string;
  transactionSuffix: string;
  onCopyBookingCode: () => void;
  onDownloadPdf: () => void;
  onBackToHome: () => void;
  onNotify: (message: string, submessage?: string) => void;
  onCheckStatus: () => PaymentVerificationOutcome;
  onSimulatePaid: () => void;
  onSimulateExpire: () => void;
  onExpireDue: (bookingId: string) => void;
  onGoToPaymentMethod: () => void;
  onPayLater: () => void;
  onOpenCheckin: () => void;
  onOpenOrders: () => void;
  onRebookRoute: (originCode: string, destinationCode: string) => void;
}

export default function ScreenSuccess({
  savedBooking,
  origin,
  destination,
  date,
  passengers,
  selectedSeats,
  paymentMethod,
  bookingCode,
  transactionSuffix,
  onCopyBookingCode,
  onDownloadPdf,
  onBackToHome,
  onNotify,
  onCheckStatus,
  onSimulatePaid,
  onSimulateExpire,
  onExpireDue,
  onGoToPaymentMethod,
  onPayLater,
  onOpenCheckin,
  onOpenOrders,
  onRebookRoute,
}: ScreenSuccessProps) {
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [checking, setChecking] = useState(false);
  const [checkMessage, setCheckMessage] = useState<string | null>(null);
  const checkTimerRef = useRef<number | null>(null);

  const mode: 'pending' | 'active' | 'cancelled' =
    savedBooking.status === 'pending'
      ? 'pending'
      : savedBooking.status === 'cancelled'
      ? 'cancelled'
      : 'active';
  const isPaid = mode === 'active';
  const expiresAt = savedBooking.expiresAt ?? null;
  const paidAt = savedBooking.paidAt ?? null;

  useEffect(() => {
    if (mode !== 'pending') return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [mode, expiresAt]);

  useEffect(() => {
    if (mode !== 'pending' || expiresAt === null) return;
    if (now < expiresAt) return;
    onExpireDue(savedBooking.id);
  }, [mode, expiresAt, now, savedBooking.id, onExpireDue]);

  useEffect(() => {
    return () => {
      if (checkTimerRef.current !== null) {
        window.clearTimeout(checkTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setChecking(false);
    setCheckMessage(null);
    if (checkTimerRef.current !== null) {
      window.clearTimeout(checkTimerRef.current);
      checkTimerRef.current = null;
    }
  }, [mode]);

  const segment = getSegmentInfo(origin, destination);
  const totalFare = segment.fare * passengers;
  // Pola bookingsData: totalPrice = tarif, serviceFee flat 5000, sisanya harga tiket.
  const totalPrice = totalFare;
  const serviceFee = 5000;
  const ticketPrice = totalPrice - serviceFee;
  const seatGroups = groupSeatsByCarriage(selectedSeats);
  const trxId =
    savedBooking.trxId ||
    `TRX-${formatTransactionDateStamp(date)}-${transactionSuffix}`;
  const originCode = extractStationCode(origin);
  const destCode = extractStationCode(destination);
  const seatSerial =
    selectedSeats.length > 0
      ? selectedSeats.map((seat) => seat.seatId).join('-')
      : '5B';
  const ticketSerial = `TKT-${originCode}-${destCode}-${seatSerial}`;

  const remainingMs = expiresAt !== null ? Math.max(0, expiresAt - now) : 0;
  const remainingSec = Math.max(0, Math.floor(remainingMs / 1000));
  const countdownLabel = `${String(Math.floor(remainingSec / 60)).padStart(2, '0')}:${String(
    remainingSec % 60
  ).padStart(2, '0')}`;
  const isUrgent = remainingSec < 60;

  const rawMethod = savedBooking.paymentMethod || paymentMethod;
  const isQrPayment =
    paymentMethod === 'QRIS' ||
    paymentMethod === 'E-Wallet' ||
    rawMethod === 'QRIS' ||
    rawMethod.startsWith('E-Wallet');
  const bankName: 'BCA' | 'BNI' | 'BRI' | 'Mandiri' = rawMethod.includes('BNI')
    ? 'BNI'
    : rawMethod.includes('BRI')
    ? 'BRI'
    : rawMethod.toLowerCase().includes('mandiri')
    ? 'Mandiri'
    : 'BCA';
  const storeName: 'Indomaret' | 'Alfamart' = rawMethod
    .toLowerCase()
    .includes('alfamart')
    ? 'Alfamart'
    : 'Indomaret';

  const bannerTitle =
    mode === 'pending'
      ? 'Menunggu Pembayaran'
      : mode === 'active'
      ? 'Pembayaran Berhasil!'
      : 'Waktu Pembayaran Habis';
  const bannerSubtitle =
    mode === 'pending'
      ? expiresAt !== null
        ? `Selesaikan pembayaran sebelum pukul ${formatWibTime(
            expiresAt
          )} WIB. Tiket otomatis dibatalkan jika melewati batas waktu.`
        : 'Selesaikan pembayaran sebelum batas waktu. Tiket otomatis dibatalkan jika melewati batas waktu.'
      : mode === 'active'
      ? paidAt !== null
        ? `E-Ticket resmi telah terbit dan siap digunakan untuk boarding. Terverifikasi pukul ${formatWibTime(
            paidAt
          )} WIB.`
        : 'E-Ticket resmi telah terbit dan siap digunakan untuk boarding.'
      : 'Pembayaran tidak diterima hingga batas waktu. Pesanan otomatis dibatalkan dan tiket tidak berlaku.';

  const handleCopy = () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(bookingCode).catch(() => {});
    }
    setCopied(true);
    onCopyBookingCode();
    window.setTimeout(() => setCopied(false), 2000);
  };

  const copyValue = (label: string, value: string) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(value.replace(/\s+/g, ''))
        .catch(() => {});
    }
    onNotify(`${label} berhasil disalin`, value);
  };

  const handleCheckStatus = () => {
    if (checking || mode !== 'pending') return;
    setChecking(true);
    setCheckMessage(null);
    checkTimerRef.current = window.setTimeout(() => {
      checkTimerRef.current = null;
      const outcome = onCheckStatus();
      setChecking(false);
      if (outcome === 'pending' || outcome === 'unchanged') {
        setCheckMessage('Pembayaran belum terdeteksi');
      }
    }, 800);
  };

  const renderPendingPaymentBody = () => {
    if (isQrPayment) {
      const isWallet =
        paymentMethod === 'E-Wallet' || rawMethod.startsWith('E-Wallet');
      return (
        <div className="flex flex-col items-center text-center gap-2">
          <img
            src={qrisPaymentImg}
            alt={isWallet ? 'QR Pembayaran E-Wallet' : 'QRIS Pembayaran'}
            className="w-[145px] h-auto object-contain rounded-[12px] shadow-[0_3px_12px_rgba(15,23,42,0.08)] block"
          />
          <p className="text-[11.5px] text-slate-500 max-w-[240px]">
            {isWallet
              ? 'Pindai QR menggunakan aplikasi e-wallet pilihan Anda, lalu selesaikan pembayaran.'
              : 'Pindai QR menggunakan aplikasi bank atau e-wallet berlogo QRIS.'}
          </p>
        </div>
      );
    }

    if (paymentMethod === 'Transfer Bank') {
      return (
        <div className="rounded-xl bg-[#F4F6F9] p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] text-slate-400 font-medium">
                Nomor Virtual Account {bankName}
              </div>
              <div className="text-[14px] font-extrabold text-[#1E2E68] tracking-wide mt-0.5 break-all">
                {BANK_VA_NUMBERS[bankName]}
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                copyValue(`Nomor VA ${bankName}`, BANK_VA_NUMBERS[bankName])
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-[11.5px] font-bold text-[#1E2E68] hover:border-[#1E2E68] shrink-0"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Salin VA</span>
            </button>
          </div>
          <p className="text-[11px] text-slate-500">
            Transfer tepat sebesar nominal tagihan sebelum batas waktu.
          </p>
        </div>
      );
    }

    if (paymentMethod === 'Minimarket') {
      const code = MINIMARKET_CODES[storeName];
      return (
        <div className="rounded-xl bg-[#F4F6F9] p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] text-slate-400 font-medium">
                Kode Pembayaran {storeName}
              </div>
              <div className="text-[14px] font-extrabold text-[#1E2E68] tracking-wide mt-0.5">
                {code}
              </div>
            </div>
            <button
              type="button"
              onClick={() => copyValue(`Kode ${storeName}`, code)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-[11.5px] font-bold text-[#1E2E68] hover:border-[#1E2E68] shrink-0"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Salin Kode</span>
            </button>
          </div>
          <p className="text-[11px] text-slate-500">
            Tunjukkan kode ini ke kasir {storeName} sebelum batas waktu.
          </p>
        </div>
      );
    }

    return (
      <div className="rounded-xl bg-[#F4F6F9] p-3.5">
        <p className="text-[12px] text-slate-600 leading-relaxed">
          Selesaikan pembayaran {paymentMethod} sebesar{' '}
          <span className="font-bold text-[#1E2E68]">
            {formatRupiah(totalPrice)}
          </span>
          . E-Ticket terbit otomatis setelah pembayaran terverifikasi.
        </p>
      </div>
    );
  };

  return (
    <main className="max-w-[940px] w-full mx-auto px-4 sm:px-6 py-7 space-y-5">
      {/* Status Banner Card */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-7 shadow-[0_2px_14px_rgba(30,46,104,0.03)]">
        <div className="flex items-start sm:items-center gap-4">
          <div
            className={`w-12 h-12 rounded-full border-2 flex items-center justify-center shrink-0 ${
              mode === 'pending'
                ? 'bg-amber-50 border-amber-400 text-[#D97706]'
                : mode === 'active'
                ? 'bg-[#16A34A]/10 border-[#16A34A] text-[#16A34A]'
                : 'bg-rose-50 border-rose-300 text-[#DC2626]'
            }`}
          >
            {mode === 'pending' ? (
              <Clock className="w-6 h-6" />
            ) : mode === 'active' ? (
              <Check className="w-6 h-6 stroke-[2.6]" />
            ) : (
              <AlertCircle className="w-6 h-6" />
            )}
          </div>
          <div className="min-w-0">
            <h1 className="text-[21px] sm:text-[23px] font-extrabold text-[#1E2E68] leading-tight">
              {bannerTitle}
            </h1>
            <p className="text-[13px] text-slate-500 mt-0.5 leading-relaxed">
              {bannerSubtitle}
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-xl bg-[#EEF2F8] px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 sm:gap-4 min-w-0">
            <span className="text-[11px] font-bold tracking-wider uppercase text-slate-500">
              KODE BOOKING:
            </span>
            <span className="text-[18px] sm:text-[20px] font-extrabold text-[#1E2E68] tracking-wide">
              {bookingCode}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              title="Salin Kode Booking"
              aria-label="Salin Kode Booking"
              className="inline-flex items-center gap-1.5 p-1.5 rounded-lg text-[#1E2E68] hover:bg-white/80 transition-colors"
            >
              {copied ? (
                <Check className="w-4 h-4 text-[#16A34A]" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-extrabold tracking-wide uppercase ${
              mode === 'pending'
                ? 'bg-amber-50 border-amber-200 text-[#D97706]'
                : mode === 'active'
                ? 'bg-[#16A34A]/10 border-[#16A34A]/30 text-[#16A34A]'
                : 'bg-rose-50 border-rose-200 text-[#DC2626]'
            }`}
          >
            {mode === 'pending' ? (
              <Clock className="w-3 h-3" />
            ) : mode === 'active' ? (
              <Check className="w-3 h-3 stroke-[3]" />
            ) : (
              <AlertCircle className="w-3 h-3" />
            )}
            <span>
              {mode === 'pending'
                ? 'MENUNGGU BAYAR'
                : mode === 'active'
                ? 'LUNAS'
                : 'KEDALUWARSA'}
            </span>
          </span>
        </div>

        {mode === 'pending' && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[#1E2E68]">
              <Clock className="w-4 h-4 text-[#D97706] shrink-0" />
              <span>Sisa waktu pembayaran</span>
            </div>
            <span
              className={`text-[24px] sm:text-[26px] font-extrabold tabular-nums leading-none ${
                isUrgent ? 'text-[#DC2626]' : 'text-[#F15A24]'
              }`}
            >
              {countdownLabel}
            </span>
          </div>
        )}

        {mode === 'active' && paidAt !== null && (
          <div className="mt-4 rounded-xl border border-[#16A34A]/20 bg-[#16A34A]/5 px-4 sm:px-5 py-3 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
            <span className="text-[12.5px] sm:text-[13px] font-bold text-[#16A34A]">
              Terverifikasi pukul {formatWibTime(paidAt)} WIB
            </span>
          </div>
        )}

        {mode === 'cancelled' && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[12.5px] font-semibold text-rose-700">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>Batas waktu pembayaran berakhir</span>
            </div>
            <span className="text-[15px] sm:text-[16px] font-extrabold text-rose-700 tabular-nums">
              00:00 — Kedaluwarsa
            </span>
          </div>
        )}
      </section>

      {/* Middle Grid: E-Ticket Details & Transaction Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Detail E-Ticket Perjalanan */}
        <section className="lg:col-span-7 min-w-0 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-[0_2px_14px_rgba(30,46,104,0.03)] flex flex-col justify-between">
          <div>
            <h2 className="text-[15.5px] font-bold text-[#1E2E68] mb-5">
              Detail E-Ticket Perjalanan
            </h2>

            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5 pb-6 border-b border-slate-100">
              <div className="min-w-0">
                <div className="text-[17px] font-extrabold text-[#1E2E68]">
                  KA Anggrek — Eksekutif (EKS)
                </div>
                <div className="text-[13.5px] font-semibold text-slate-700 mt-1.5 break-words">
                  {origin} → {destination}
                </div>
                <div className="text-[12px] text-slate-400 mt-1">
                  {segment.duration} · Lintas Utara PP
                </div>
              </div>

              <div className="flex flex-col items-center shrink-0 self-center sm:self-start">
                {isPaid ? (
                  <>
                    <div className="bg-white border-[1.5px] border-[#CBD5E1] rounded-[12px] p-[10px] shadow-2xs">
                      <BoardingQrCode
                        value={`${ticketSerial}|${bookingCode}|${origin}|${destination}|${date}|${seatGroups
                          .map(
                            ({ carriage, seatIds }) =>
                              `${carriage}:${seatIds.join(',')}`
                          )
                          .join('|')}`}
                      />
                    </div>
                    <span className="text-[11.5px] font-medium text-slate-500 mt-2">
                      Pindai saat boarding
                    </span>
                    <span className="text-[11px] font-bold tracking-wider text-[#1E2E68] font-mono mt-0.5">
                      {ticketSerial}
                    </span>
                  </>
                ) : mode === 'pending' ? (
                  <>
                    <div className="w-[190px] min-h-[190px] bg-slate-100 border border-slate-200 rounded-[12px] p-4 flex flex-col items-center justify-center text-center gap-2">
                      <div className="w-11 h-11 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500">
                        <Lock className="w-5 h-5" />
                      </div>
                      <p className="text-[11.5px] font-semibold leading-snug text-slate-600">
                        QR Boarding E-Ticket terbuka otomatis setelah pembayaran
                        terverifikasi
                      </p>
                    </div>
                    <span className="text-[11.5px] font-medium text-slate-400 mt-2">
                      QR Boarding terkunci
                    </span>
                    <span className="text-[11px] font-bold tracking-wider text-slate-400 font-mono mt-0.5">
                      {ticketSerial}
                    </span>
                  </>
                ) : (
                  <>
                    <div className="w-[190px] min-h-[190px] bg-rose-50 border border-rose-200 rounded-[12px] p-4 flex flex-col items-center justify-center text-center gap-2">
                      <div className="w-11 h-11 rounded-full bg-white border border-rose-200 flex items-center justify-center text-rose-600">
                        <Lock className="w-5 h-5" />
                      </div>
                      <p className="text-[12px] font-extrabold text-rose-700">
                        Tiket tidak berlaku
                      </p>
                      <p className="text-[11px] text-rose-600/80">
                        QR Boarding dinonaktifkan karena pembayaran kedaluwarsa.
                      </p>
                    </div>
                    <span className="text-[11.5px] font-medium text-rose-500 mt-2">
                      QR Boarding terkunci
                    </span>
                    <span className="text-[11px] font-bold tracking-wider text-slate-400 font-mono mt-0.5 line-through">
                      {ticketSerial}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="py-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                  JADWAL KEBERANGKATAN
                </div>
                <div className="text-[13.5px] font-bold text-slate-800 mt-1">
                  {formatDateWithDay(date)} · {segment.departureTime}
                </div>
              </div>
              <div>
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                  PENUMPANG
                </div>
                <div className="text-[13.5px] font-bold text-slate-800 mt-1">
                  {passengers} Dewasa
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-[#EEF2F8] px-4 py-3 flex items-center justify-between gap-3">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
              TEMPAT DUDUK
            </span>
            <ul className="text-right text-[13.5px] font-extrabold text-[#1E2E68]">
              {seatGroups.map(({ carriage, seatIds }) => (
                <li key={carriage}>
                  {carriage} · Kursi {seatIds.join(', ')}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Right: Rincian Transaksi */}
        <aside className="lg:col-span-5 min-w-0 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-[0_2px_14px_rgba(30,46,104,0.03)] flex flex-col justify-between">
          <div>
            <h2 className="text-[15.5px] font-bold text-[#1E2E68] mb-5">
              Rincian Transaksi
            </h2>

            <div className="space-y-4 pb-5 border-b border-slate-100">
              <div>
                <div className="text-[11px] text-slate-400">ID Transaksi</div>
                <div className="text-[13px] font-bold text-[#1E2E68] mt-0.5 break-all">
                  {trxId}
                </div>
              </div>

              <div>
                <div className="text-[11px] text-slate-400">Metode</div>
                <div className="text-[13px] font-bold text-slate-800 mt-0.5">
                  {paymentMethod}
                </div>
              </div>

              {isPaid && paidAt !== null && (
                <div>
                  <div className="text-[11px] text-slate-400">
                    Waktu Verifikasi
                  </div>
                  <div className="text-[13px] font-bold text-[#1E2E68] mt-0.5">
                    {formatWibTime(paidAt)} WIB
                  </div>
                </div>
              )}
            </div>

            {mode === 'pending' && (
              <div className="py-5 border-b border-slate-100 space-y-3.5">
                {renderPendingPaymentBody()}

                <div className="flex items-center justify-center">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-[#D97706] text-[11.5px] font-bold">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>Menunggu Pembayaran Masuk</span>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleCheckStatus}
                  disabled={checking}
                  className="w-full h-11 rounded-xl bg-[#1E2E68] hover:bg-[#162352] disabled:opacity-70 text-white text-[12.5px] font-bold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  {checking ? (
                    <>
                      <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                      <span>Memeriksa Status...</span>
                    </>
                  ) : (
                    <span>Cek Status Pembayaran</span>
                  )}
                </button>

                {checkMessage && (
                  <div
                    role="status"
                    className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 flex items-start gap-2 text-[12px] font-semibold text-[#92400E]"
                  >
                    <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706]" />
                    <span>{checkMessage}</span>
                  </div>
                )}
              </div>
            )}

            {mode === 'active' && (
              <div className="py-5 border-b border-slate-100">
                <div className="rounded-xl border border-[#16A34A]/25 bg-[#16A34A]/5 p-3.5 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-[12.5px] font-extrabold text-[#16A34A]">
                      Pembayaran Terverifikasi
                    </div>
                    <div className="text-[11.5px] text-slate-600 mt-0.5">
                      E-Ticket aktif dan siap digunakan untuk boarding.
                    </div>
                  </div>
                </div>
              </div>
            )}

            {mode === 'cancelled' && (
              <div className="py-5 border-b border-slate-100">
                <div className="relative overflow-hidden rounded-xl border border-rose-200 bg-rose-50/40 p-4 min-h-[178px] flex items-center justify-center">
                  {isQrPayment ? (
                    <img
                      src={qrisPaymentImg}
                      alt=""
                      aria-hidden="true"
                      className="w-[145px] h-auto object-contain rounded-[12px] blur-[5px] opacity-40 grayscale select-none pointer-events-none"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="w-full max-w-[220px] space-y-2 blur-[4px] opacity-40 select-none pointer-events-none"
                    >
                      <div className="h-3 w-1/2 rounded bg-slate-400" />
                      <div className="h-5 w-4/5 rounded bg-slate-400" />
                      <div className="h-3 w-2/3 rounded bg-slate-300" />
                      <div className="h-9 w-full rounded-lg bg-slate-300" />
                    </div>
                  )}
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 px-4 text-center bg-white/35">
                    <AlertCircle className="w-5 h-5 text-rose-600" />
                    <span className="text-[12px] font-extrabold text-rose-700">
                      QR Tidak Berlaku — Jangan Transfer
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="py-5 space-y-2.5 border-b border-slate-100 text-[13px]">
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">
                  Harga Tiket ({passengers}x)
                </span>
                <span className="font-bold text-slate-800">
                  {formatRupiah(ticketPrice)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">Biaya Layanan</span>
                <span className="font-bold text-slate-800">
                  {formatRupiah(serviceFee)}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="text-[11.5px] font-bold text-[#1E2E68]">
                  {mode === 'pending'
                    ? 'Total Harus Dibayar'
                    : mode === 'active'
                    ? 'Total Dibayar'
                    : 'Total Tagihan (Batal)'}
                </div>
                <div className="text-[26px] font-extrabold text-[#F15A24] leading-tight mt-1">
                  {formatRupiah(totalPrice)}
                </div>
              </div>

              {mode === 'pending' && (
                <button
                  type="button"
                  onClick={() =>
                    copyValue('Nominal pembayaran', String(totalPrice))
                  }
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-slate-200 bg-white hover:border-[#1E2E68] text-[11.5px] font-bold text-[#1E2E68] shrink-0"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin Nominal</span>
                </button>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Demo Simulation Panel (pending only) */}
      {mode === 'pending' && (
        <section className="rounded-2xl border border-dashed border-amber-300 bg-amber-50/70 px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Info className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
            <div>
              <div className="text-[12.5px] font-bold text-[#1E2E68]">
                Mode Demo:
              </div>
              <div className="text-[11.5px] text-slate-500">
                Gunakan kontrol simulasi untuk menguji status pembayaran.
              </div>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <button
              type="button"
              onClick={onSimulatePaid}
              className="h-10 px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803d] text-white text-[12px] font-bold inline-flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Simulasi: Uang Masuk (Lunas)</span>
            </button>
            <button
              type="button"
              onClick={onSimulateExpire}
              className="h-9 px-3 rounded-lg text-[11.5px] font-semibold text-slate-500 hover:text-rose-600 underline underline-offset-2"
            >
              Simulasi: Waktu Habis
            </button>
          </div>
        </section>
      )}

      {/* Bottom Action Bar */}
      <section className="bg-white rounded-2xl border border-slate-200/80 px-5 sm:px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-[0_2px_14px_rgba(30,46,104,0.03)]">
        <div>
          <div className="text-[13.5px] font-bold text-[#1E2E68]">
            {mode === 'pending'
              ? 'Selesaikan pembayaran Anda'
              : mode === 'active'
              ? 'Selamat menikmati perjalanan Anda'
              : 'Pesanan ini sudah kedaluwarsa'}
          </div>
          <div className="text-[12px] text-slate-400 mt-0.5">
            {mode === 'pending'
              ? 'Pesanan tetap tersimpan di Pesanan Saya sampai batas waktu berakhir.'
              : mode === 'active'
              ? 'Simpan E-Ticket untuk kemudahan boarding.'
              : 'Pesan ulang rute yang sama untuk mendapatkan jadwal dan kursi baru.'}
          </div>
        </div>

        {mode === 'pending' && (
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-start gap-2.5">
            <div className="flex flex-col items-stretch">
              <button
                type="button"
                disabled
                title="Tersedia setelah lunas"
                className="h-11 px-5 rounded-xl border border-slate-200 bg-slate-50 text-slate-400 text-[13px] font-bold inline-flex items-center justify-center gap-2 cursor-not-allowed"
              >
                <Download className="w-4 h-4" />
                <span>Unduh E-Ticket (PDF)</span>
              </button>
              <span className="text-[10.5px] text-slate-400 text-center mt-1">
                Tersedia setelah lunas
              </span>
            </div>
            <button
              type="button"
              onClick={onGoToPaymentMethod}
              className="h-11 px-5 rounded-xl border border-[#1E2E68] bg-white hover:bg-slate-50 text-[#1E2E68] text-[13px] font-bold inline-flex items-center justify-center transition-colors"
            >
              Ganti Metode Pembayaran
            </button>
            <button
              type="button"
              onClick={onPayLater}
              className="h-11 px-5 rounded-xl bg-[#1E2E68] hover:bg-[#162352] text-white text-[13px] font-bold inline-flex items-center justify-center transition-colors"
            >
              Bayar Nanti (Pesanan Saya)
            </button>
          </div>
        )}

        {mode === 'active' && (
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
            <button
              type="button"
              onClick={onDownloadPdf}
              className="h-11 px-5 rounded-xl border border-[#1E2E68] bg-white hover:bg-slate-50 text-[#1E2E68] text-[13px] font-bold inline-flex items-center justify-center gap-2 transition-all"
            >
              <Download className="w-4 h-4" />
              <span>Unduh E-Ticket (PDF)</span>
            </button>

            <button
              type="button"
              onClick={onOpenCheckin}
              className="h-11 px-5 rounded-xl border border-[#1E2E68]/25 bg-[#1E2E68]/5 hover:bg-[#1E2E68]/10 text-[#1E2E68] text-[13px] font-bold inline-flex items-center justify-center transition-colors"
            >
              {savedBooking.isCheckedIn
                ? 'Lihat Boarding Pass'
                : 'Check-in Sekarang'}
            </button>

            <button
              type="button"
              onClick={onBackToHome}
              className="h-11 px-6 rounded-xl bg-[#F15A24] hover:bg-[#df4e1a] active:scale-[0.99] text-white text-[13px] font-bold inline-flex items-center justify-center transition-all shadow-xs"
            >
              Kembali ke Beranda
            </button>
          </div>
        )}

        {mode === 'cancelled' && (
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                onRebookRoute(
                  savedBooking.originCode,
                  savedBooking.destinationCode
                )
              }
              className="h-11 px-6 rounded-xl bg-[#F15A24] hover:bg-[#df4e1a] active:scale-[0.99] text-white text-[13px] font-bold inline-flex items-center justify-center transition-all shadow-xs"
            >
              Pesan Ulang Rute Ini
            </button>

            <button
              type="button"
              onClick={onOpenOrders}
              className="h-11 px-5 rounded-xl border border-[#1E2E68] bg-white hover:bg-slate-50 text-[#1E2E68] text-[13px] font-bold inline-flex items-center justify-center transition-colors"
            >
              Lihat di Pesanan Saya
            </button>

            <button
              type="button"
              onClick={onBackToHome}
              className="h-11 px-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[#1E2E68] text-[13px] font-bold inline-flex items-center justify-center transition-colors"
            >
              Kembali ke Beranda
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
