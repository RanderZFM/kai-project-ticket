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
  Lock,
  MapPin,
  QrCode,
  ReceiptText,
  ShieldCheck,
  Store,
  TrainFront,
  Wallet,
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

export default function ScreenPayment({
  origin,
  destination,
  date,
  passengers,
  selectedSeats,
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

  useEffect(() => {
    if (!pendingExpiresAt) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [pendingExpiresAt]);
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
    <main className="max-w-[980px] w-full mx-auto px-4 sm:px-6 py-7 space-y-6">
      {pendingExpiresAt && (
        <div className="bg-[#F15A24]/10 border border-[#F15A24]/30 rounded-2xl px-4 sm:px-5 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-[13px] font-semibold text-[#1E2E68]">
            <Clock className="w-4 h-4 text-[#F15A24] shrink-0" />
            <span>Selesaikan pembayaran pesanan tertunda Anda sebelum waktu habis</span>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#F15A24] text-white text-[12px] font-bold shrink-0">
            Sisa{' '}
            {(() => {
              const diff = Math.max(0, Math.floor((pendingExpiresAt - now) / 1000));
              const m = String(Math.floor(diff / 60)).padStart(2, '0');
              const s = String(diff % 60).padStart(2, '0');
              return `${m}:${s}`;
            })()}
          </span>
        </div>
      )}

      {/* Heading */}
      <div>
        <h1 className="text-[24px] sm:text-[26px] font-extrabold text-[#1E2E68] tracking-tight">
          Satu langkah lagi menuju perjalanan Anda
        </h1>
        <p className="text-[13.5px] text-slate-500 mt-1">
          Periksa detail pesanan, lalu pilih metode pembayaran yang Anda inginkan.
        </p>
      </div>

      {/* Two Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Payment Methods Card */}
        <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-[0_2px_12px_rgba(30,46,104,0.03)]">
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

          {/* Total Box */}
          <div className="mt-3 rounded-xl bg-[#EEF2F8] p-4">
            <div className="text-[11.5px] font-bold text-[#1E2E68]">
              Total Pembayaran
            </div>
            <div className="text-[24px] font-extrabold text-[#F15A24] leading-tight mt-1">
              {formatRupiah(totalFare)}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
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
          className="sm:w-[300px] h-12 rounded-xl bg-[#F15A24] hover:bg-[#df4e1a] active:scale-[0.99] text-white font-bold text-[14px] px-6 inline-flex items-center justify-center gap-2.5 shadow-sm transition-all"
        >
          <Lock className="w-4 h-4" />
          <span>Bayar Sekarang</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </section>
    </main>
  );
}
