import React from 'react';
import { ArrowLeft, Check, Search, User, X } from 'lucide-react';

export function KaiLogo() {
  return (
    <svg
      width="62"
      height="28"
      viewBox="0 0 124 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="KAI Logo"
      className="shrink-0"
    >
      {/* K in Deep Blue */}
      <path
        d="M12 6H27L21 26L41 6H58L35 27L51 50H34L22 32L18 50H3L12 6Z"
        fill="#1E2E68"
      />
      {/* Stylized A + I in KAI Orange with speed slash */}
      <path
        d="M72 6H91L101 50H85L83.2 40H65.5L59.5 50H44L72 6ZM71.8 29.5H81.3L78.8 16.5L71.8 29.5Z"
        fill="#F15A24"
      />
      <path d="M107 6H122L113 50H98L107 6Z" fill="#1E2E68" />
      {/* Signature orange swoosh accent across A/I */}
      <path
        d="M52 38C69 31 92 22 121 16L119 24C94 30 74 37 56 45L52 38Z"
        fill="#F15A24"
      />
    </svg>
  );
}

interface HeaderProps {
  step: 1 | 2 | 3 | 4;
  activeView?: 'booking' | 'orders' | 'checkin';
  onBack?: () => void;
  onLogoClick: () => void;
  onOpenOrders?: () => void;
  onOpenCheckin?: () => void;
  onOpenAccount?: () => void;
  onOpenSearch?: () => void;
}

export function Header({
  step,
  activeView = 'booking',
  onBack,
  onLogoClick,
  onOpenOrders,
  onOpenCheckin,
  onOpenAccount,
  onOpenSearch,
}: HeaderProps) {
  const showMainNav = activeView !== 'booking' || step === 1;

  return (
    <header className="bg-white border-b border-slate-100">
      <div className="max-w-[1120px] mx-auto px-4 sm:px-8 h-[72px] flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onLogoClick}
          className="flex items-center gap-3.5 text-left group focus:outline-none"
        >
          <KaiLogo />
          <div className="h-7 w-px bg-slate-200 hidden sm:block" />
          <div className="hidden sm:block">
            <div className="text-[13px] font-bold text-[#1E2E68] leading-tight group-hover:text-[#F15A24] transition-colors">
              Kereta Api Indonesia
            </div>
            <div className="text-[11px] text-slate-400 leading-tight mt-0.5">
              Pemesanan tiket kereta api
            </div>
          </div>
        </button>

        {showMainNav && (
          <nav className="flex items-center gap-2 sm:gap-7">
            <button
              type="button"
              onClick={onLogoClick}
              className={`text-[12px] sm:text-[13px] transition-colors cursor-pointer ${
                activeView === 'booking'
                  ? 'font-bold text-[#1E2E68] hover:text-[#F15A24]'
                  : 'font-medium text-slate-500 hover:text-[#1E2E68]'
              }`}
            >
              Beranda
            </button>
            <button
              type="button"
              onClick={() => onOpenOrders?.()}
              className={`relative py-1.5 text-[12px] sm:text-[13px] transition-colors cursor-pointer ${
                activeView === 'orders'
                  ? 'font-bold text-[#1E2E68]'
                  : 'font-medium text-slate-500 hover:text-[#1E2E68]'
              }`}
            >
              Pesanan Saya
              {activeView === 'orders' && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 right-0 -bottom-[2px] h-[2.5px] rounded-full bg-[#1E2E68]"
                />
              )}
            </button>
            <button
              type="button"
              onClick={() => onOpenCheckin?.()}
              className={`relative py-1.5 text-[12px] sm:text-[13px] transition-colors cursor-pointer ${
                activeView === 'checkin'
                  ? 'font-bold text-[#1E2E68]'
                  : 'font-medium text-slate-500 hover:text-[#1E2E68]'
              }`}
            >
              Check-in
              {activeView === 'checkin' && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 right-0 -bottom-[2px] h-[2.5px] rounded-full bg-[#1E2E68]"
                />
              )}
            </button>
            <button
              type="button"
              onClick={() => onOpenAccount?.()}
              aria-label="Akun Saya"
              className="inline-flex items-center gap-2 px-2.5 sm:px-3.5 py-2 rounded-full border border-slate-200 text-[12px] font-semibold text-[#1E2E68] hover:border-[#1E2E68]/30 hover:bg-slate-50 transition-all"
            >
              <User className="w-3.5 h-3.5 text-[#1E2E68]" />
              <span className="hidden sm:inline">Akun Saya</span>
            </button>
            <button
              type="button"
              aria-label="Pencarian cepat"
              onClick={() => onOpenSearch?.()}
              className="inline-flex p-1.5 sm:p-2 rounded-full text-[#1E2E68] hover:bg-slate-100 transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>
          </nav>
        )}

        {activeView === 'booking' && (step === 2 || step === 3) && onBack && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white text-[13px] font-semibold text-[#1E2E68] hover:bg-slate-50 hover:border-slate-300 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali</span>
          </button>
        )}
      </div>
    </header>
  );
}

interface StepperProps {
  step: 1 | 2 | 3 | 4;
  paymentStatus?: 'pending' | 'active' | 'cancelled';
  onStepClick?: (targetStep: 1 | 2 | 3) => void;
}

export function Stepper({ step, paymentStatus, onStepClick }: StepperProps) {
  const steps: Array<{ id: 1 | 2 | 3; label: string; doneLabel: string }> = [
    { id: 1, label: 'Pilih Rute', doneLabel: step === 4 ? '1 Pilih Rute' : 'Pilih Rute' },
    { id: 2, label: 'Pilih Kursi', doneLabel: step === 4 ? '2 Pilih Kursi' : 'Pilih Kursi' },
    { id: 3, label: 'Bayar', doneLabel: step === 4 ? '3 Bayar' : 'Bayar' },
  ];

  return (
    <div className="bg-white border-b border-slate-200/70">
      <div className="max-w-[1120px] mx-auto px-4 sm:px-8 py-4 flex items-center justify-center">
        <div className="flex items-center gap-3 sm:gap-5">
          {steps.map((item, idx) => {
            const canNavigate =
              onStepClick && step !== 4 && item.id < step;
            const isFinalStep = step === 4 && item.id === 3;
            const pendingFinal = isFinalStep && paymentStatus === 'pending';
            const failedFinal = isFinalStep && paymentStatus === 'cancelled';
            const completedFinal =
              step === 4
                ? item.id < 3 || (item.id === 3 && !pendingFinal && !failedFinal)
                : step > item.id;
            const isActive = step !== 4 && step === item.id;

            let circleClass = 'bg-white border border-slate-200 text-slate-400';
            let labelClass = 'font-medium text-slate-400';
            let content: React.ReactNode = item.id;

            if (step === 4) {
              if (item.id < 3) {
                circleClass =
                  paymentStatus === 'cancelled'
                    ? 'bg-slate-300 text-white shadow-xs'
                    : 'bg-[#1E2E68] text-white shadow-xs';
                labelClass =
                  paymentStatus === 'cancelled'
                    ? 'font-semibold text-slate-500'
                    : 'font-semibold text-[#1E2E68]';
                content = <Check className="w-3.5 h-3.5 stroke-[2.6]" />;
              } else if (pendingFinal) {
                circleClass =
                  'bg-amber-100 text-[#D97706] border border-amber-400 shadow-xs';
                labelClass = 'font-bold text-[#D97706]';
              } else if (failedFinal) {
                circleClass = 'bg-[#DC2626] text-white shadow-xs';
                labelClass = 'font-bold text-[#DC2626]';
                content = <X className="w-3.5 h-3.5 stroke-[2.6]" />;
              } else {
                circleClass = 'bg-[#16A34A] text-white shadow-xs';
                labelClass = 'font-bold text-[#1E2E68]';
                content = <Check className="w-3.5 h-3.5 stroke-[2.6]" />;
              }
            } else if (completedFinal || isActive) {
              circleClass = 'bg-[#1E2E68] text-white shadow-xs';
              labelClass = isActive
                ? 'font-bold text-[#1E2E68]'
                : 'font-semibold text-[#1E2E68]';
              content = completedFinal ? (
                <Check className="w-3.5 h-3.5 stroke-[2.6]" />
              ) : (
                item.id
              );
            }

            const connectorClass =
              step !== 4
                ? step > item.id
                  ? 'bg-[#1E2E68]/60'
                  : 'bg-slate-200'
                : paymentStatus === 'pending'
                ? idx === 0
                  ? 'bg-[#1E2E68]/60'
                  : 'bg-amber-300'
                : paymentStatus === 'cancelled'
                ? idx === 0
                  ? 'bg-slate-300'
                  : 'bg-rose-300'
                : 'bg-[#16A34A]/60';

            return (
              <React.Fragment key={item.id}>
                <button
                  type="button"
                  disabled={!canNavigate}
                  onClick={() => canNavigate && onStepClick(item.id)}
                  className={`flex items-center gap-2.5 group ${
                    canNavigate ? 'cursor-pointer' : 'cursor-default'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-bold transition-all ${circleClass}`}
                  >
                    {content}
                  </span>
                  <span
                    className={`text-[13px] transition-colors ${labelClass} ${
                      canNavigate ? 'group-hover:text-[#F15A24]' : ''
                    }`}
                  >
                    {step === 4 || item.id < step
                      ? item.doneLabel
                      : item.label}
                  </span>
                </button>

                {idx < steps.length - 1 && (
                  <div
                    className={`w-10 sm:w-20 h-[1.5px] rounded-full transition-colors ${connectorClass}`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface FooterProps {
  onLinkClick: (title: string, description: string) => void;
}

export function Footer({ onLinkClick }: FooterProps) {
  const links = [
    {
      label: 'Tentang Kami',
      desc: 'PT Kereta Api Indonesia (Persero) menyediakan layanan transportasi kereta api antarkota yang aman, tepat waktu, dan nyaman.',
    },
    {
      label: 'FAQ',
      desc: 'Pertanyaan umum seputar pemesanan tiket KA Anggrek, pemilihan kursi eksekutif, serta metode pembayaran digital.',
    },
    {
      label: 'Syarat & Ketentuan',
      desc: 'Tiket berlaku sesuai identitas penumpang yang terdaftar dan jadwal keberangkatan yang tertera pada E-Ticket resmi.',
    },
    {
      label: 'Kebijakan Privasi',
      desc: 'Data perjalanan dan transaksi pembayaran Anda dilindungi dengan enkripsi keamanan berstandar PCI DSS.',
    },
    {
      label: 'Hubungi Kami',
      desc: 'Contact Center KAI 121 · WhatsApp Resmi 08111-2111-121 · Email cs@kai.id (Layanan 24 Jam).',
    },
  ];

  return (
    <footer className="bg-white border-t border-slate-200/70 mt-auto">
      <div className="max-w-[1120px] mx-auto px-4 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-slate-400">
        <div>© 2023 m.tiketkai.com</div>
        <div className="flex flex-wrap items-center justify-center gap-5">
          {links.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onLinkClick(item.label, item.desc)}
              className="hover:text-[#1E2E68] transition-colors"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </footer>
  );
}

export interface ToastItem {
  id: number;
  message: string;
  submessage?: string;
}

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto bg-[#1E2E68] text-white rounded-xl px-4 py-3.5 shadow-xl border border-white/10 flex items-start gap-3 animate-[fadeIn_0.2s_ease-out]"
        >
          <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 mt-0.5">
            <Check className="w-3.5 h-3.5 stroke-[2.8]" />
          </span>
          <div className="flex-1 min-w-0">
            <div className="text-[13px] font-semibold leading-snug">{t.message}</div>
            {t.submessage && (
              <div className="text-[11.5px] text-slate-200 mt-0.5 leading-snug">
                {t.submessage}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            className="text-slate-300 hover:text-white p-0.5"
            aria-label="Tutup notifikasi"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function InfoModal({
  info,
  onClose,
}: {
  info: { title: string; description: string } | null;
  onClose: () => void;
}) {
  if (!info) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <h3 className="text-[17px] font-bold text-[#1E2E68]">{info.title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-[13.5px] text-slate-600 leading-relaxed mt-2.5">
          {info.description}
        </p>
        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#1E2E68] text-white text-[13px] font-semibold hover:bg-[#162352] transition-colors"
          >
            Mengerti
          </button>
        </div>
      </div>
    </div>
  );
}
