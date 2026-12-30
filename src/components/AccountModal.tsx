import React, { useState } from 'react';
import {
  CheckCircle2,
  RotateCcw,
  Ticket,
  User,
  X,
} from 'lucide-react';
import { UserProfile } from '../data/profileData';

interface AccountModalProps {
  profile: UserProfile;
  stats: { active: number; completed: number; checkedIn: number };
  onSave: (profile: UserProfile) => void;
  onResetDemo: () => void;
  onClose: () => void;
}

export default function AccountModal({
  profile,
  stats,
  onSave,
  onResetDemo,
  onClose,
}: AccountModalProps) {
  const [draft, setDraft] = useState<UserProfile>(profile);
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = draft.name.trim();
    const nik = draft.nik.trim();
    if (!name || !nik) {
      setError('Nama lengkap dan NIK wajib diisi.');
      return;
    }
    setError(null);
    onSave({
      name,
      nik,
      email: draft.email.trim(),
      phone: draft.phone.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Akun Saya"
    >
      <div
        className="bg-white rounded-2xl border border-slate-100 w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#1E2E68]/8 text-[#1E2E68] flex items-center justify-center shrink-0">
              <User className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[16px] font-bold text-[#1E2E68] leading-tight">
                Akun Saya
              </h2>
              <p className="text-[11.5px] text-slate-400 mt-0.5 truncate">
                KAI Access · Profil Penumpang
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Akun Saya"
            className="p-1.5 rounded-lg text-slate-400 hover:text-[#1E2E68] hover:bg-slate-100 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 sm:px-6 py-5 space-y-5">
          {/* Ringkasan Statistik */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl bg-[#F4F6F9] p-3 text-center">
              <Ticket className="w-4 h-4 text-[#1E2E68] mx-auto" />
              <div className="text-[20px] font-extrabold text-[#1E2E68] mt-1">
                {stats.active}
              </div>
              <div className="text-[10.5px] font-semibold text-slate-500">
                Tiket Aktif
              </div>
            </div>
            <div className="rounded-xl bg-[#F4F6F9] p-3 text-center">
              <CheckCircle2 className="w-4 h-4 text-[#F15A24] mx-auto" />
              <div className="text-[20px] font-extrabold text-[#1E2E68] mt-1">
                {stats.completed}
              </div>
              <div className="text-[10.5px] font-semibold text-slate-500">
                Selesai
              </div>
            </div>
            <div className="rounded-xl bg-[#F4F6F9] p-3 text-center">
              <CheckCircle2 className="w-4 h-4 text-[#16A34A] mx-auto" />
              <div className="text-[20px] font-extrabold text-[#1E2E68] mt-1">
                {stats.checkedIn}
              </div>
              <div className="text-[10.5px] font-semibold text-slate-500">
                Sudah Check-in
              </div>
            </div>
          </div>

          {/* Form Profil */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label
                htmlFor="profile-name"
                className="block text-[11.5px] font-bold text-slate-600 mb-1.5"
              >
                Nama Lengkap
              </label>
              <input
                id="profile-name"
                type="text"
                value={draft.name}
                onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="Nama sesuai identitas"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-[13px] font-bold text-[#1E2E68] placeholder:font-medium placeholder:text-slate-400 focus:outline-none focus:border-[#1E2E68]"
              />
            </div>
            <div>
              <label
                htmlFor="profile-nik"
                className="block text-[11.5px] font-bold text-slate-600 mb-1.5"
              >
                NIK
              </label>
              <input
                id="profile-nik"
                type="text"
                value={draft.nik}
                onChange={(e) => setDraft((prev) => ({ ...prev, nik: e.target.value }))}
                placeholder="32************01"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-[13px] font-semibold text-[#1E2E68] placeholder:font-medium placeholder:text-slate-400 focus:outline-none focus:border-[#1E2E68]"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Tersinkron ke kartu Data Penumpang di Step 2 &amp; Step 3. Tiket lama
                tidak diubah.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="profile-email"
                  className="block text-[11.5px] font-bold text-slate-600 mb-1.5"
                >
                  Email <span className="font-medium text-slate-400">(Opsional)</span>
                </label>
                <input
                  id="profile-email"
                  type="email"
                  value={draft.email}
                  onChange={(e) => setDraft((prev) => ({ ...prev, email: e.target.value }))}
                  placeholder="nama@email.com"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-[13px] font-semibold text-[#1E2E68] placeholder:font-medium placeholder:text-slate-400 focus:outline-none focus:border-[#1E2E68]"
                />
              </div>
              <div>
                <label
                  htmlFor="profile-phone"
                  className="block text-[11.5px] font-bold text-slate-600 mb-1.5"
                >
                  No. HP <span className="font-medium text-slate-400">(Opsional)</span>
                </label>
                <input
                  id="profile-phone"
                  type="tel"
                  value={draft.phone}
                  onChange={(e) => setDraft((prev) => ({ ...prev, phone: e.target.value }))}
                  placeholder="0812-xxxx-xxxx"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-[13px] font-semibold text-[#1E2E68] placeholder:font-medium placeholder:text-slate-400 focus:outline-none focus:border-[#1E2E68]"
                />
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12px] font-semibold text-rose-700"
              >
                {error}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 h-11 rounded-xl border border-slate-200 text-[#1E2E68] text-[13px] font-bold hover:bg-slate-50"
              >
                Tutup
              </button>
              <button
                type="submit"
                className="flex-1 h-11 rounded-xl bg-[#1E2E68] hover:bg-[#162352] text-white text-[13px] font-bold"
              >
                Simpan Perubahan
              </button>
            </div>
          </form>

          {/* Reset Data Demo */}
          <div className="pt-4 border-t border-slate-100">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-2 text-[12px] font-bold text-slate-500 hover:text-[#F15A24]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Data Demo</span>
              </button>
            ) : (
              <div className="rounded-xl border border-[#F15A24]/30 bg-[#F15A24]/10 p-3.5 space-y-2.5">
                <div className="text-[12.5px] font-bold text-[#1E2E68]">
                  Reset profil dan seluruh pesanan ke data awal?
                </div>
                <p className="text-[11.5px] text-slate-600">
                  Perubahan profil, pesanan, dan status check-in akan diganti dengan
                  data seed demo.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3.5 h-9 rounded-lg bg-white border border-slate-200 text-[#1E2E68] text-[12px] font-bold"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={onResetDemo}
                    className="px-3.5 h-9 rounded-lg bg-[#F15A24] hover:bg-[#df4e1a] text-white text-[12px] font-bold"
                  >
                    Ya, Reset
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
