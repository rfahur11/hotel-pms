# Locale (`ID` Default) & Full `ID` / `EN` Localization Plan

- [x] Sub-Step 1: Single Source of Truth (`ID` Default + `NEXT_LOCALE` Cookie + Hero Tagline Fix)
  - Read `NEXT_LOCALE` cookie in `src/app/layout.tsx` (default `'id'`) and pass `initialLocale` to `<LanguageProvider>`.
  - Update `LanguageProvider` in `src/lib/i18n.tsx` to strictly default to `'id'`, sync `localStorage` (`hps_locale`), `NEXT_LOCALE` cookie, and `<html lang="...">` atomically on toggle.
  - Fix Hero headline in `src/app/page.tsx` so `locale === 'id'` never gets overwritten by English `settings.tagline` (use `t.hero.tagline` for `id`, or `settings.tagline` only when `locale === 'en'` / Indonesian when `locale === 'id'`), and update `seed-paradise.ts`.

- [x] Sub-Step 2: Localize DateRangePicker & GuestsRoomsPicker + Hero Schema Fields
  - Added bilingual Hero columns (`heroBadgeId`, `heroBadgeEn`, `heroTitleId`, `heroTitleEn`, `heroSubtitleId`, `heroSubtitleEn`) to `src/db/schema.ts` & `src/services/settings.ts` and pushed to Neon Postgres.
  - Localized `DateRangePicker.tsx` (`Kam, 03 Des → Sab, 05 Des`, `2 malam`) & `GuestsRoomsPicker.tsx` (`2 Dewasa, 0 Anak, 1 Kamar`) for `ID` / `EN`.

- [x] Sub-Step 3: Full `ID` / `EN` Audit Across Public Pages & Modals + Hero Settings Panel
  - Added "Tampilan Hero Beranda / Homepage Hero Section" Card to `src/app/pms/settings/page.tsx` with WebP image uploader (`/api/pms/upload`), `16:9` `<Image>` preview, and bilingual `ID` / `EN` fields (`heroBadgeId/En`, `heroTitleId/En`, `heroSubtitleId/En`).
  - Wired `src/app/page.tsx` Hero section to render `heroImageUrl`, `heroBadgeId/En`, `heroTitleId/En`, and `heroSubtitleId/En` dynamically by active `locale`, and updated `src/db/seed-paradise.ts`.
  - Verified with `npx tsc --noEmit`, `npm test` (13/13 suites, 55 tests), and `npm run lint`.
