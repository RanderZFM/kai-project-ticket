import React, { useState } from 'react';
import { Check, CheckCircle2, Copy, Download } from 'lucide-react';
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

interface ScreenSuccessProps {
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
}

export default function ScreenSuccess({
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
}: ScreenSuccessProps) {
  const [copied, setCopied] = useState(false);
  const segment = getSegmentInfo(origin, destination);
  const totalFare = segment.fare * passengers;
  // Pola bookingsData: totalPrice = tarif, serviceFee flat 5000, sisanya harga tiket.
  const totalPrice = totalFare;
  const serviceFee = 5000;
  const ticketPrice = totalPrice - serviceFee;
  const seatGroups = groupSeatsByCarriage(selectedSeats);
  const trxId = `TRX-${formatTransactionDateStamp(date)}-${transactionSuffix}`;
  const originCode = extractStationCode(origin);
  const destCode = extractStationCode(destination);
  const seatSerial =
    selectedSeats.length > 0
      ? selectedSeats.map((seat) => seat.seatId).join('-')
      : '5B';
  const ticketSerial = `TKT-${originCode}-${destCode}-${seatSerial}`;

  const handleCopy = () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(bookingCode).catch(() => {});
    }
    setCopied(true);
    onCopyBookingCode();
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <main className="max-w-[940px] w-full mx-auto px-4 sm:px-6 py-7 space-y-5">
      {/* Success Banner Card */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-7 shadow-[0_2px_14px_rgba(30,46,104,0.03)]">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-[#16A34A]/10 border-2 border-[#16A34A] flex items-center justify-center text-[#16A34A] shrink-0">
            <Check className="w-6 h-6 stroke-[2.6]" />
          </div>
          <div>
            <h1 className="text-[21px] sm:text-[23px] font-extrabold text-[#1E2E68] leading-tight">
              Pembayaran Berhasil!
            </h1>
            <p className="text-[13px] text-slate-500 mt-0.5">
              E-Ticket resmi telah terbit dan siap digunakan untuk boarding
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-xl bg-[#EEF2F8] px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 sm:gap-4">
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

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#16A34A]/10 border border-[#16A34A]/30 text-[#16A34A] text-[11px] font-extrabold tracking-wide uppercase">
            <Check className="w-3 h-3 stroke-[3]" />
            <span>LUNAS</span>
          </span>
        </div>
      </section>

      {/* Middle Grid: E-Ticket Details & Transaction Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Detail E-Ticket Perjalanan */}
        <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-[0_2px_14px_rgba(30,46,104,0.03)] flex flex-col justify-between">
          <div>
            <h2 className="text-[15.5px] font-bold text-[#1E2E68] mb-5">
              Detail E-Ticket Perjalanan
            </h2>

            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5 pb-6 border-b border-slate-100">
              <div>
                <div className="text-[17px] font-extrabold text-[#1E2E68]">
                  KA Anggrek — Eksekutif (EKS)
                </div>
                <div className="text-[13.5px] font-semibold text-slate-700 mt-1.5">
                  {origin} → {destination}
                </div>
                <div className="text-[12px] text-slate-400 mt-1">
                  {segment.duration} · Lintas Utara PP
                </div>
              </div>

              <div className="flex flex-col items-center shrink-0 self-center sm:self-start">
                <div className="bg-white border-[1.5px] border-[#CBD5E1] rounded-[12px] p-[10px] shadow-2xs">
                  <BoardingQrCode
                    value={`${ticketSerial}|${bookingCode}|${origin}|${destination}|${date}|${seatGroups.map(({ carriage, seatIds }) => `${carriage}:${seatIds.join(',')}`).join('|')}`}
                  />
                </div>
                <span className="text-[11.5px] font-medium text-slate-500 mt-2">
                  Pindai saat boarding
                </span>
                <span className="text-[11px] font-bold tracking-wider text-[#1E2E68] font-mono mt-0.5">
                  {ticketSerial}
                </span>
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
                <li key={carriage}>{carriage} · Kursi {seatIds.join(', ')}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* Right: Rincian Transaksi */}
        <aside className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-[0_2px_14px_rgba(30,46,104,0.03)] flex flex-col justify-between">
          <div>
            <h2 className="text-[15.5px] font-bold text-[#1E2E68] mb-5">
              Rincian Transaksi
            </h2>

            <div className="space-y-4 pb-5 border-b border-slate-100">
              <div>
                <div className="text-[11px] text-slate-400">ID Transaksi</div>
                <div className="text-[13px] font-bold text-[#1E2E68] mt-0.5">
                  {trxId}
                </div>
              </div>

              <div>
                <div className="text-[11px] text-slate-400">Metode</div>
                <div className="text-[13px] font-bold text-slate-800 mt-0.5">
                  {paymentMethod}
                </div>
              </div>
            </div>

            {/* Embedded QRIS Payment Verification */}
            <div className="py-5 border-b border-slate-100 flex flex-col items-center">
              <img
                src={qrisPaymentImg}
                alt="QRIS Pembayaran Terverifikasi"
                className="w-[145px] h-auto object-contain rounded-[12px] shadow-[0_3px_12px_rgba(15,23,42,0.08)] block"
              />
              <div className="mt-2.5 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#16A34A]">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Pembayaran QRIS Terverifikasi</span>
              </div>
            </div>

            <div className="py-5 space-y-2.5 border-b border-slate-100 text-[13px]">
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">Harga Tiket ({passengers}x)</span>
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
            <div className="text-[11.5px] font-bold text-[#1E2E68]">Total Dibayar</div>
            <div className="text-[26px] font-extrabold text-[#F15A24] leading-tight mt-1">
              {formatRupiah(totalPrice)}
            </div>
          </div>
        </aside>
      </div>

      {/* Bottom Action Bar */}
      <section className="bg-white rounded-2xl border border-slate-200/80 px-5 sm:px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-[0_2px_14px_rgba(30,46,104,0.03)]">
        <div>
          <div className="text-[13.5px] font-bold text-[#1E2E68]">
            Selamat menikmati perjalanan Anda
          </div>
          <div className="text-[12px] text-slate-400 mt-0.5">
            Simpan E-Ticket untuk kemudahan boarding.
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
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
            onClick={onBackToHome}
            className="h-11 px-6 rounded-xl bg-[#F15A24] hover:bg-[#df4e1a] active:scale-[0.99] text-white text-[13px] font-bold inline-flex items-center justify-center transition-all shadow-xs"
          >
            Kembali ke Beranda
          </button>
        </div>
      </section>
    </main>
  );
}
