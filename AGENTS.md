# figma-make-app

React + Vite + Tailwind CSS project running inside Figma Make.

## Development Server

A Vite development server is **already running** on `$PORT` (default 8443). You don't need to start it manually.

- Preview URL: The user can access the running app through the preview panel
- Hot reload: Changes to source files are reflected immediately

## Project Structure

This is the canonical project structure. Start with task-relevant files below. Only follow imports or inspect other files when required, when a documented path is missing, or when the repository contradicts this guide.

- `src/main.tsx` - React entrypoint; imports `src/index.css` and mounts `src/App.tsx` into the `#root` element
- `src/App.tsx` - Primary application component and the usual starting point for UI work
- `src/index.css` - Global CSS entrypoint and Tailwind CSS v4 import
- `index.html` - Vite HTML shell containing the `#root` element and loading `src/main.tsx`
- `package.json` - Project dependencies and the Vite build, development, preview, and formatting scripts
- `vite.config.ts` - Vite configuration with React, Tailwind CSS v4, and Figma Make plugins plus the `@` alias for `src`
- `.mise.toml` - Toolchain versions for Node.js and pnpm

## Dependencies

- Runtime: React 19 and React DOM 19
- Styling: Tailwind CSS v4 with the `@tailwindcss/vite` plugin
- Build tooling: Vite 8, TypeScript 5.7, and `@vitejs/plugin-react`
- Formatting: oxfmt

## Styling

This project uses **Tailwind CSS v4** through the `@tailwindcss/vite` plugin configured in `vite.config.ts`. `src/index.css` imports Tailwind with `@import 'tailwindcss';`. Use Tailwind utility classes directly in JSX and put global CSS or Tailwind v4 theme customization in `src/index.css`. This scaffold does not need a Tailwind config file or PostCSS config.

`src/main.tsx` imports `src/index.css`, so global font wiring belongs in `src/index.css`. Keep CSS `@import` statements first, then add any `@font-face` rules and font-family defaults there.

Tailwind emits utility classes in `@layer utilities`, and CSS outside any cascade layer overrides every layer regardless of specificity. Put global element styles, such as resets and defaults for `body`, headings, `button`, or `input`, inside `@layer base { ... }` so utility classes on those elements still apply. Tailwind's Preflight already applies `box-sizing: border-box`, removes default margins, and sets `font: inherit` on form controls, so do not repeat those rules.

## Code quality

- Use double quotes for strings containing apostrophes (`"We're here to help"`), or escape them in single-quoted strings. An unescaped apostrophe in a single-quoted string breaks the build.
- Ensure JSX tags are closed and braces are balanced.
- Export components as default exports.

## File Map

Key source files (under `src/`):
- `src/main.tsx` — React entrypoint; imports `src/index.css` and mounts `src/App.tsx`
- `src/App.tsx` — Primary app component with booking flow (steps 1–4), state management, and view routing
- `src/index.css` — Global CSS; Tailwind CSS v4 import + design token defaults
- `src/components/Layout.tsx` — `KaiLogo`, `Header`, `Stepper`, `Footer`, `ToastContainer`, `InfoModal`
- `src/components/ScreenRoute.tsx` — Rute pemesanan awal: stasiun, tanggal, penumpang, CTA "Cari Kereta"
- `src/components/ScreenSeats.tsx` — Pemilihan kursi dengan grid gerbong, total harga, continue to payment
- `src/components/ScreenPayment.tsx` — Pilih metode pembayaran (Kartu, Transfer Bank, E-Wallet, QRIS, Minimarket); submit membuat/memperbarui pesanan `pending` (bukan langsung LUNAS)
- `src/components/ScreenOrders.tsx` — Daftar pesanan dengan filter status, pencarian, aksi: batalkan, reschedule, check-in, E-Ticket
- `src/components/ScreenCheckin.tsx` — Halaman Check-in: cari tiket via kode booking/NIK, konfirmasi ketentuan, E-Boarding Pass pakai `QrCodeSvg`, daftar tiket aktif
- `src/components/AccountModal.tsx` — Modal profil Akun Saya (form tersimpan, statistik tiket, reset data demo dengan konfirmasi)
- `src/components/QuickSearch.tsx` — Popover pencarian cepat kode booking dari navbar
- `src/components/ScreenSuccess.tsx` — Halaman pembayaran 3 mode (`pending` Menunggu Pembayaran dengan countdown 15 menit, `active`/`completed` LUNAS dengan boarding QR, `cancelled` Kedaluwarsa); QR boarding hanya dirender saat lunas
- `src/data/kaiData.ts` — Stasiun (GMR/CN/SMT/SBI), segment info, format Rupiah, kursi terisi, toggle seat
- `src/data/bookingsData.ts` — `SavedBooking` interface (termasuk `paidAt?` opsional), `localStorage` sync (`tiketkai_bookings_v1`), bookings seed
- `src/data/profileData.ts` — `UserProfile`, `localStorage` sync (`tiketkai_profile_v1`), default profil `Fathur Syarif`
- `src/utils/paymentService.ts` — Guard transisi pembayaran (`PAYMENT_WINDOW_MS`, `isPaymentExpired`, `expirePendingBooking`, `verifyPaymentStatus`), sesi order aktif (`sessionStorage` `tiketkai_active_order_v1`), dan integration point gateway pembayaran

## Design Tokens KAI

- Deep Blue: `#1E2E68`
- Orange: `#F15A24`
- Success Green: `#16A34A`
- Canvas: `#F4F6F9`
- Card: `#FFFFFF`
- Border radius: `16px`

## Verification

Before committing or creating PRs, run:

```bash
pnpm exec tsc --noEmit
pnpm build
```

Both must pass cleanly. `pnpm build` must produce zero warnings/errors for CSS/JS.