import React, { useEffect, useState } from 'react';
import {
  Armchair,
  ArrowRight,
  Building2,
  Calendar,
  ChevronDown,
  Clock,
  Copy,
  CreditCard,
  Info,
  Lock,
  MapPin,
  MessageCircle,
  QrCode,
  ReceiptText,
  ShieldCheck,
  Store,
  TrainFront,
  Wallet,
  X,
} from 'lucide-react';
import {
  PaymentMethodName,
  SeatSelection,
  formatDateWithDay,
  formatRupiah,
  getSegmentInfo,
  groupSeatsByCarriage,
} from '../data/kaiData';
import QrCodeSvg from './QrCodeSvg';

interface ScreenPaymentProps {
  origin: string;
  destination: string;
  date: string;
  passengers: number;
  selectedSeats: SeatSelection[];
  passengerName: string;
  passengerNik: string;
  paymentMethod: PaymentMethodName;
  pendingExpiresAt?: number | null;
  onSelectPaymentMethod: (method: PaymentMethodName) => void;
  onPayNow: () => void;
  onNotify: (message: string, submessage?: string) => void;
}

interface MethodDefinition {
  id: PaymentMethodName;
  title: string;
  subtitle: string;
  rightLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PAYMENT_METHODS: MethodDefinition[] = [
  {
    id: 'Kartu Debit / Kredit',
    title: 'Kartu Debit / Kredit',
    subtitle: 'Visa, Mastercard, JCB, dan lainnya',
    rightLabel: 'VISA / Mastercard / JCB',
    icon: CreditCard,
  },
  {
    id: 'Transfer Bank',
    title: 'Transfer Bank',
    subtitle: 'BCA, BNI, BRI, Mandiri, dan lainnya',
    rightLabel: 'BCA · BNI · BRI · mandiri',
    icon: Building2,
  },
  {
    id: 'E-Wallet',
    title: 'E-Wallet',
    subtitle: 'GoPay, OVO, DANA, ShopeePay',
    rightLabel: 'GoPay · OVO · DANA',
    icon: Wallet,
  },
  {
    id: 'QRIS',
    title: 'QRIS',
    subtitle: 'Scan QR untuk pembayaran',
    rightLabel: 'QRIS',
    icon: QrCode,
  },
  {
    id: 'Minimarket',
    title: 'Minimarket',
    subtitle: 'Indomaret / Alfamart',
    rightLabel: 'Indomaret · Alfamart',
    icon: Store,
  },
];

const BANK_VA_NUMBERS: Record<string, string> = {
  BCA: '8801 0812 9920 4412',
  BNI: '8277 0812 9920 4412',
  BRI: '1288 0812 9920 4412',
  Mandiri: '8902 0812 9920 4412',
};

const PAYMENT_TIMEOUT_SECONDS = 899; // 14:59
const SERVICE_FEE = 5000;

const FAQ_ITEMS: { q: string; a: string }[] = [
  {
    q: 'Pembayaran Gagal',
    a: 'Pembayaran gagal biasanya berarti dana belum terpotong. Tunggu beberapa menit, lalu coba lagi dengan metode lain. Jika dana terpotong, dana otomatis dikembalikan maksimal 7 hari kerja.',
  },
  {
    q: 'QRIS',
    a: 'Buka aplikasi bank / e-wallet berlogo QRIS, pindai kode QR, pastikan nominal sesuai, lalu konfirmasi. Selesaikan sebelum waktu habis agar kursi tetap aman.',
  },
  {
    q: 'Reschedule',
    a: 'Buka Pesanan Saya, pilih tiket, tekan Reschedule. Pilih tanggal baru (minimal besok) dan jam keberangkatan 08.30 atau 20.30 WIB. Perubahan langsung tersimpan.',
  },
  {
    q: 'Status Kursi',
    a: 'Kursi terkunci setelah pembayaran berhasil. Sebelum bayar, kursi bebas diubah di halaman pilih kursi. Cek status tiket (pending / aktif) di Pesanan Saya.',
  },
];

export default function ScreenPayment({
  origin,
  destination,
  date,
  passengers,
  selectedSeats,
  passengerName,
  passengerNik,
  paymentMethod,
  pendingExpiresAt,
  onSelectPaymentMethod,
  onPayNow,
  onNotify,
}: ScreenPaymentProps) {
  const [expandedMethod, setExpandedMethod] = useState<PaymentMethodName | null>(
    paymentMethod
  );
  const [now, setNow] = useState(() => Date.now());
  // Transaksi baru mulai 14:59; resume pending pakai sisa waktu expiresAt.
  const [deadline, setDeadline] = useState<number>(() =>
    pendingExpiresAt ?? Date.now() + PAYMENT_TIMEOUT_SECONDS * 1000
  );
  const [chatOpen, setChatOpen] = useState(false);
  const [activeFaq, setActiveFaq] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!chatOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setChatOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [chatOpen]);
  const [cardNumber, setCardNumber] = useState('4532 8910 4421 8890');
  const [cardHolder, setCardHolder] = useState('PENUMPANG KAI');
  const [cardExpiry, setCardExpiry] = useState('09/28');
  const [cardCvv, setCardCvv] = useState('842');

  const [selectedBank, setSelectedBank] = useState<'BCA' | 'BNI' | 'BRI' | 'Mandiri'>('BCA');
  const [selectedWallet, setSelectedWallet] = useState<
    'GoPay' | 'OVO' | 'DANA' | 'ShopeePay'
  >('GoPay');
  const [walletPhone, setWalletPhone] = useState('0812-8890-2025');
  const [selectedStore, setSelectedStore] = useState<'Indomaret' | 'Alfamart'>(
    'Indomaret'
  );

  const segment = getSegmentInfo(origin, destination);
  const totalFare = segment.fare * passengers;
  // Pola bookingsData: totalPrice = tarif, serviceFee flat 5000, sisanya harga tiket.
  const totalPrice = totalFare;
  const serviceFee = SERVICE_FEE;
  const ticketPrice = totalPrice - serviceFee;

  const secondsLeft = Math.max(0, Math.floor((deadline - now) / 1000));
  const isTimeout = secondsLeft === 0;
  const isResumingPending =
    pendingExpiresAt !== null && pendingExpiresAt !== undefined;
  const timerLabel = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(
    secondsLeft % 60
  ).padStart(2, '0')}`;

  const handleSimulateTimeout = () => {
    setDeadline(Date.now());
  };

  const handleRetryPayment = () => {
    setDeadline(Date.now() + PAYMENT_TIMEOUT_SECONDS * 1000);
    setExpandedMethod(null);
  };

  const handleMethodClick = (method: PaymentMethodName) => {
    onSelectPaymentMethod(method);
    setExpandedMethod((cur) => (cur === method ? null : method));
  };

  const handleCopyText = (label: string, text: string) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text.replace(/\s+/g, '')).catch(() => {});
    }
    onNotify(`${label} berhasil disalin`, text);
  };

  const formatCardInput = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  const formatExpiryInput = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) {
      return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    }
    return digits;
  };

  return (
    <main className="max-w-[980px] w-full mx-auto px-4 sm:px-6 pt-7 pb-28 md:pb-7 space-y-6">
      {/* Heading */}
      <div>
        <h1 className="text-[24px] sm:text-[26px] font-extrabold text-[#1E2E68] tracking-tight">
          Satu langkah lagi menuju perjalanan Anda
        </h1>
        <p className="text-[13.5px] text-slate-500 mt-1">
          Periksa detail pesanan, lalu pilih metode pembayaran. Pesanan dibuat dengan status menunggu pembayaran.
        </p>
      </div>

      {/* Two Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Payment Methods Card */}
        <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-[0_2px_12px_rgba(30,46,104,0.03)]">
          {/* Countdown Bar */}
          <div className="mb-4 rounded-xl border border-[#F15A24]/30 bg-[#F15A24]/10 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[#1E2E68]">
              <Clock className="w-4 h-4 text-[#F15A24] shrink-0" />
              <span>Selesaikan pembayaran dalam</span>
              <span className="font-extrabold text-[#F15A24] tabular-nums">
                {timerLabel}
              </span>
            </div>
            <button
              type="button"
              onClick={handleSimulateTimeout}
              className="text-[11px] text-slate-400 underline underline-offset-2 hover:text-[#F15A24] cursor-pointer"
            >
              Simulasi Timeout
            </button>
          </div>

          {/* Timeout Recovery Alert */}
          {isTimeout && (
            <div className="mb-4 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-bold text-rose-700">
                  Waktu pembayaran habis. Kursi Anda sementara tetap aman.
                </div>
                <button
                  type="button"
                  onClick={handleRetryPayment}
                  className="mt-2.5 h-9 px-4 rounded-lg bg-[#1E2E68] hover:bg-[#16224f] text-white text-[12.5px] font-bold cursor-pointer"
                >
                  Coba Metode Lain
                </button>
              </div>
            </div>
          )}

          <div className="flex items-start gap-3.5 mb-5">
            <div className="w-10 h-10 rounded-xl bg-[#F4F6F9] flex items-center justify-center text-[#1E2E68] shrink-0">
              <CreditCard className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="text-[16px] font-bold text-[#1E2E68]">Metode Pembayaran</h2>
              <p className="text-[12px] text-slate-400 mt-0.5">
                Pilih cara bayar yang paling nyaman untuk Anda.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {PAYMENT_METHODS.map((item) => {
              const Icon = item.icon;
              const isSelected = paymentMethod === item.id;
              const isExpanded = expandedMethod === item.id;

              return (
                <div
                  key={item.id}
                  className={`rounded-xl border transition-all overflow-hidden ${
                    isSelected
                      ? 'border-[#1E2E68] bg-[#FAFBFD] shadow-[0_2px_10px_rgba(30,46,104,0.05)]'
                      : 'border-slate-200/90 bg-white hover:border-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleMethodClick(item.id)}
                    className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      {/* Radio Indicator */}
                      <span
                        className={`w-4.5 h-4.5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                          isSelected
                            ? 'border-[#F15A24] border-2'
                            : 'border-slate-300'
                        }`}
                      >
                        {isSelected && (
                          <span className="w-2 h-2 rounded-full bg-[#F15A24]" />
                        )}
                      </span>

                      <div className="w-9 h-9 rounded-lg bg-[#F4F6F9] flex items-center justify-center text-[#1E2E68] shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>

                      <div className="min-w-0">
                        <div className="text-[13.5px] font-bold text-[#1E2E68]">
                          {item.title}
                        </div>
                        <div className="text-[11.5px] text-slate-400 truncate">
                          {item.subtitle}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="hidden sm:inline-block text-[11px] font-bold text-[#1E2E68]">
                        {item.rightLabel}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                          isExpanded ? 'rotate-180 text-[#1E2E68]' : ''
                        }`}
                      />
                    </div>
                  </button>

                  {/* Accordion Details */}
                  {isExpanded && (
                    <div className="px-4 pb-4 pt-2 border-t border-slate-200/60 bg-white">
                      {item.id === 'Kartu Debit / Kredit' && (
                        <div className="space-y-3 pt-1">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                              Nomor Kartu
                            </label>
                            <input
                              type="text"
                              value={cardNumber}
                              onChange={(e) =>
                                setCardNumber(formatCardInput(e.target.value))
                              }
                              placeholder="4532 •••• •••• ••••"
                              className="w-full h-10 px-3 rounded-lg border border-slate-200 text-[13px] font-semibold text-[#1E2E68] focus:outline-none focus:border-[#1E2E68]"
                            />
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <div className="sm:col-span-1">
                              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                Masa Berlaku
                              </label>
                              <input
                                type="text"
                                value={cardExpiry}
                                onChange={(e) =>
                                  setCardExpiry(formatExpiryInput(e.target.value))
                                }
                                placeholder="MM/YY"
                                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-[13px] font-semibold text-[#1E2E68] focus:outline-none focus:border-[#1E2E68]"
                              />
                            </div>
                            <div className="sm:col-span-1">
                              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                CVV
                              </label>
                              <input
                                type="password"
                                maxLength={4}
                                value={cardCvv}
                                onChange={(e) =>
                                  setCardCvv(e.target.value.replace(/\D/g, ''))
                                }
                                placeholder="•••"
                                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-[13px] font-semibold text-[#1E2E68] focus:outline-none focus:border-[#1E2E68]"
                              />
                            </div>
                            <div className="sm:col-span-1">
                              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                Nama di Kartu
                              </label>
                              <input
                                type="text"
                                value={cardHolder}
                                onChange={(e) =>
                                  setCardHolder(e.target.value.toUpperCase())
                                }
                                placeholder="NAMA LENGKAP"
                                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-[13px] font-semibold text-[#1E2E68] focus:outline-none focus:border-[#1E2E68]"
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {item.id === 'Transfer Bank' && (
                        <div className="space-y-3 pt-1">
                          <div className="flex flex-wrap gap-2">
                            {(['BCA', 'BNI', 'BRI', 'Mandiri'] as const).map((bank) => (
                              <button
                                key={bank}
                                type="button"
                                onClick={() => setSelectedBank(bank)}
                                className={`px-3 py-1.5 rounded-lg text-[12px] font-bold border transition-colors ${
                                  selectedBank === bank
                                    ? 'bg-[#1E2E68] text-white border-[#1E2E68]'
                                    : 'bg-white text-[#1E2E68] border-slate-200 hover:bg-slate-50'
                                }`}
                              >
                                Bank {bank}
                              </button>
                            ))}
                          </div>
                          <div className="rounded-xl bg-[#F4F6F9] p-3.5 flex items-center justify-between gap-3">
                            <div>
                              <div className="text-[11px] text-slate-400 font-medium">
                                Nomor Virtual Account {selectedBank}
                              </div>
                              <div className="text-[14px] font-extrabold text-[#1E2E68] tracking-wide mt-0.5">
                                {BANK_VA_NUMBERS[selectedBank]}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyText(
                                  `Nomor VA ${selectedBank}`,
                                  BANK_VA_NUMBERS[selectedBank]
                                )
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-[11.5px] font-bold text-[#1E2E68] hover:border-[#1E2E68]"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              <span>Salin VA</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {item.id === 'E-Wallet' && (
                        <div className="space-y-3 pt-1">
                          <div className="flex flex-wrap gap-2">
                            {(['GoPay', 'OVO', 'DANA', 'ShopeePay'] as const).map(
                              (w) => (
                                <button
                                  key={w}
                                  type="button"
                                  onClick={() => setSelectedWallet(w)}
                                  className={`px-3 py-1.5 rounded-lg text-[12px] font-bold border transition-colors ${
                                    selectedWallet === w
                                      ? 'bg-[#1E2E68] text-white border-[#1E2E68]'
                                      : 'bg-white text-[#1E2E68] border-slate-200 hover:bg-slate-50'
                                  }`}
                                >
                                  {w}
                                </button>
                              )
                            )}
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                              Nomor HP Terdaftar ({selectedWallet})
                            </label>
                            <input
                              type="tel"
                              value={walletPhone}
                              onChange={(e) => setWalletPhone(e.target.value)}
                              placeholder="0812-xxxx-xxxx"
                              className="w-full h-10 px-3 rounded-lg border border-slate-200 text-[13px] font-semibold text-[#1E2E68] focus:outline-none focus:border-[#1E2E68]"
                            />
                          </div>
                        </div>
                      )}

                      {item.id === 'QRIS' && (
                        <div className="pt-1 flex flex-col sm:flex-row items-center gap-4 bg-[#F4F6F9] rounded-xl p-3.5">
                          <div className="p-2.5 bg-white rounded-xl border border-slate-200 shrink-0">
                            <QrCodeSvg
                              value={`QRIS-KAI-${origin}-${destination}-${totalFare}`}
                              size={92}
                            />
                          </div>
                          <div className="text-center sm:text-left">
                            <div className="text-[12.5px] font-bold text-[#1E2E68]">
                              PT Kereta Api Indonesia (Persero)
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              NMID: ID1025008819201 · Mendukung seluruh aplikasi
                              perbankan & e-wallet berlogo QRIS.
                            </div>
                            <div className="mt-2 inline-block px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                              Nominal Otomatis: {formatRupiah(totalFare)}
                            </div>
                          </div>
                        </div>
                      )}

                      {item.id === 'Minimarket' && (
                        <div className="space-y-3 pt-1">
                          <div className="flex gap-2">
                            {(['Indomaret', 'Alfamart'] as const).map((store) => (
                              <button
                                key={store}
                                type="button"
                                onClick={() => setSelectedStore(store)}
                                className={`px-3.5 py-1.5 rounded-lg text-[12px] font-bold border transition-colors ${
                                  selectedStore === store
                                    ? 'bg-[#1E2E68] text-white border-[#1E2E68]'
                                    : 'bg-white text-[#1E2E68] border-slate-200 hover:bg-slate-50'
                                }`}
                              >
                                {store}
                              </button>
                            ))}
                          </div>
                          <div className="rounded-xl bg-[#F4F6F9] p-3.5 flex items-center justify-between gap-3">
                            <div>
                              <div className="text-[11px] text-slate-400 font-medium">
                                Kode Pembayaran {selectedStore}
                              </div>
                              <div className="text-[14px] font-extrabold text-[#1E2E68] tracking-wide mt-0.5">
                                KAI-{selectedStore === 'Indomaret' ? '8829' : '7741'}-1105
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyText(
                                  `Kode ${selectedStore}`,
                                  `KAI-${
                                    selectedStore === 'Indomaret' ? '8829' : '7741'
                                  }-1105`
                                )
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-[11.5px] font-bold text-[#1E2E68] hover:border-[#1E2E68]"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              <span>Salin Kode</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Right Booking Summary Card */}
        <aside className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-[0_2px_12px_rgba(30,46,104,0.03)]">
          {/* Data Penumpang */}
          <div className="mb-4 rounded-xl bg-[#F4F6F9] px-3.5 py-3">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Data Penumpang
              </span>
              <span className="text-[10.5px] font-bold text-[#16A34A]">Verified</span>
            </div>
            <div className="text-[13px] font-bold text-[#1E2E68]">{passengerName}</div>
            <div className="text-[11.5px] text-slate-400 mt-0.5">
              NIK: {passengerNik}
            </div>
          </div>

          <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
            <ReceiptText className="w-4.5 h-4.5 text-[#1E2E68]" />
            <h2 className="text-[15.5px] font-bold text-[#1E2E68]">
              Ringkasan Pemesanan
            </h2>
          </div>

          <div className="divide-y divide-slate-100">
            {/* Train */}
            <div className="py-3.5 flex items-start gap-3">
              <TrainFront className="w-4 h-4 text-[#1E2E68] mt-0.5 shrink-0" />
              <div>
                <div className="text-[13.5px] font-bold text-[#1E2E68]">KA Anggrek</div>
                <div className="text-[11.5px] text-slate-400">
                  Eksekutif (EKS) · {passengers} Dewasa
                </div>
              </div>
            </div>

            {/* Date & Time */}
            <div className="py-3.5 flex items-start gap-3">
              <Calendar className="w-4 h-4 text-[#1E2E68] mt-0.5 shrink-0" />
              <div>
                <div className="text-[13.5px] font-bold text-[#1E2E68]">
                  {formatDateWithDay(date)}
                </div>
                <div className="text-[11.5px] text-slate-400">
                  {segment.departureTime}
                </div>
              </div>
            </div>

            {/* Route */}
            <div className="py-3.5 flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[#1E2E68] mt-0.5 shrink-0" />
              <div>
                <div className="text-[13px] font-bold text-[#1E2E68] leading-snug">
                  {origin} → {destination}
                </div>
                <div className="text-[11.5px] text-slate-400 mt-0.5">
                  {segment.duration} · Lintas Utara PP
                </div>
              </div>
            </div>

            {/* Seat */}
            <div className="py-3.5 flex items-start gap-3">
              <Armchair className="w-4 h-4 text-[#1E2E68] mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-bold text-[#1E2E68]">Kursi</div>
                {groupSeatsByCarriage(selectedSeats).map(({ carriage, seatIds }) => (
                  <div key={carriage} className="flex items-center justify-between gap-2 mt-1">
                    <span className="text-[11.5px] text-slate-400">{carriage}</span>
                    <span className="px-3 py-1.5 rounded-lg bg-[#EEF2F8] text-[#1E2E68] text-[13px] font-extrabold">
                      {seatIds.join(', ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Cost Breakdown & Total Box */}
          <div className="mt-3 rounded-xl bg-[#EEF2F8] p-4 space-y-2">
            <div className="flex items-center justify-between gap-3 text-[13px]">
              <span className="text-slate-500">Harga Tiket ({passengers}x)</span>
              <span className="font-bold text-slate-800">
                {formatRupiah(ticketPrice)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 text-[13px]">
              <span className="text-slate-500">Biaya Layanan</span>
              <span className="font-bold text-slate-800">
                {formatRupiah(serviceFee)}
              </span>
            </div>
            <div className="pt-2.5 border-t border-slate-200/80 flex items-baseline justify-between gap-3">
              <span className="text-[12.5px] font-extrabold text-[#1E2E68]">
                Total Pembayaran
              </span>
              <span className="text-[24px] font-extrabold text-[#F15A24] leading-tight">
                {formatRupiah(totalPrice)}
              </span>
            </div>
            <div className="text-[11px] text-slate-500">
              Untuk {passengers} penumpang · Metode: {paymentMethod}
            </div>
          </div>
        </aside>
      </div>

      {/* Bottom PCI-DSS & Pay Action Card */}
      <section className="bg-white rounded-2xl border border-slate-200/80 px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_4px_20px_rgba(30,46,104,0.05)]">
        <div className="flex items-center gap-3.5">
          <div className="w-9 h-9 rounded-full bg-[#F4F6F9] flex items-center justify-center text-[#1E2E68] shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[13.5px] font-bold text-[#1E2E68]">
              Pembayaran Anda aman dan terlindungi
            </div>
            <div className="text-[11.5px] text-slate-400">
              Menggunakan sistem keamanan berstandar PCI DSS
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onPayNow}
          disabled={isTimeout}
          className={`sm:w-[300px] h-12 rounded-xl font-bold text-[14px] px-6 inline-flex items-center justify-center gap-2.5 shadow-sm transition-all ${
            isTimeout
              ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
              : 'bg-[#F15A24] hover:bg-[#df4e1a] active:scale-[0.99] text-white'
          }`}
        >
          <Lock className="w-4 h-4" />
          <span>
            {isResumingPending
              ? 'Simpan Metode & Lanjutkan Bayar'
              : 'Buat Pesanan & Lanjutkan Bayar'}
          </span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </section>

      {/* Tanya AI KAI Chat Widget */}
      {chatOpen && (
        <div className="fixed bottom-20 left-4 right-4 sm:left-auto sm:right-6 sm:w-[340px] z-40 bg-white rounded-2xl border border-slate-200 shadow-[0_12px_40px_rgba(30,46,104,0.25)] overflow-hidden">
          <div className="bg-[#1E2E68] px-4 py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-white min-w-0">
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span className="text-[13.5px] font-bold truncate">Tanya AI KAI</span>
            </div>
            <button
              type="button"
              onClick={() => setChatOpen(false)}
              aria-label="Tutup Tanya AI KAI"
              className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-3.5 bg-[#F4F6F9] space-y-3 max-h-[50vh] overflow-y-auto">
            {activeFaq ? (
              <div className="rounded-xl bg-white border border-slate-200 px-3.5 py-3 text-[12.5px] leading-relaxed text-slate-600">
                {FAQ_ITEMS.find((item) => item.q === activeFaq)?.a}
              </div>
            ) : (
              <div className="text-[12.5px] text-slate-500">
                Halo! Saya asisten KAI. Pilih pertanyaan cepat di bawah ini:
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              {FAQ_ITEMS.map((item) => (
                <button
                  key={item.q}
                  type="button"
                  onClick={() => setActiveFaq(item.q)}
                  className={`px-2.5 py-2 rounded-lg border text-[11.5px] font-bold text-left transition-colors ${
                    activeFaq === item.q
                      ? 'bg-[#1E2E68] border-[#1E2E68] text-white'
                      : 'bg-white border-slate-200 text-[#1E2E68] hover:border-[#1E2E68]'
                  }`}
                >
                  {item.q}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setChatOpen((open) => !open)}
        aria-label="Tanya AI KAI"
        className="fixed bottom-4 right-4 sm:right-6 z-40 h-12 px-4 rounded-full bg-[#1E2E68] hover:bg-[#16224f] text-white text-[13px] font-bold shadow-[0_6px_20px_rgba(30,46,104,0.35)] inline-flex items-center gap-2 cursor-pointer"
      >
        <MessageCircle className="w-4 h-4" />
        <span>Tanya AI KAI</span>
      </button>
    </main>
  );
}
