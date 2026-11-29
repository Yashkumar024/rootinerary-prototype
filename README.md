# Rootinerary — plant guide & care notebook (prototype)

A responsive React + TypeScript prototype (Vite). All data is local; no backend or API keys.

```bash
npm install
npm run dev      # http://127.0.0.1:5183
```

## Try the main flow

1. **Welcome** → "Get started".
2. **Where do you live?** Type a city, an area or a full address and press Find (or use your current location).
   The place's climate and season months come from five years of real weather records, and the
   best-matching plants appear straight away under "Suits {place}". Offline, you can describe the weather yourself.
   Then spaces, conditions and check-in rhythm.
3. **Discover** → filter, toggle "Best matches only", save plants with the bookmark button.
4. Open a plant for its fit reasons, care guide and season-by-season notes for your location.
5. **Notebook** → add where it lives, health and notes. Empty notebook offers a starter set.
6. **Planner** → tick tasks done (with undo), "Later" moves a task to your next check-in, adjust rhythm and per-plant reminders.
7. **Shops** → "Find it nearby" from a plant, filter by plant / open now, list or schematic map.
8. **Your setup** (header) changes any preference later; "Reset prototype" starts over.

## Where things live

- `src/data/` — sample plants, the six climates, and **sample** shops (fictional, clearly labelled).
- `src/lib/care.ts` — fit scoring (space, climate, light, humidity, check-ins, size) and the single watering-interval
  function used by every screen. Indoor humidity is estimated from the climate (heated winters count as dry) unless
  the user sets it under Conditions.
- `src/lib/placeLookup.ts` — place search via OpenStreetMap Nominatim (runs only when the user presses Find,
  per its usage policy; falls back to Open-Meteo's town search) and climate detection from Open-Meteo weather
  records. Both are free with no API key. Only what the user types, or their position if they choose, is sent.
- `src/lib/schedule.ts` — builds the two-week care plan around the user's check-in days.
- `src/components/PlantArt.tsx` — SVG plant illustrations.

## Running it on iPhone and Android

There are two routes. Both use the same code.

### 1. Installable web app (works today, no app store)
Live copy: https://yashkumar024.github.io/rootinerary-prototype/ — publish changes with `npm run deploy`
(builds and pushes `dist/` to the `gh-pages` branch).

`npm run build` produces `dist/`, a PWA with a manifest, icons and an offline cache.
Host `dist/` on any HTTPS static host (GitHub Pages, Netlify, Vercel, Cloudflare Pages), then:
- **iPhone (Safari):** Share → *Add to Home Screen*.
- **Android (Chrome):** menu → *Install app* / *Add to Home screen*.

To try it on your phone over Wi‑Fi first: `npm run phone`, then open the "Network" address it prints
(phone and Mac on the same network). Installing with an offline cache needs HTTPS, so do that on a hosted copy.

### 2. Native apps for the App Store and Google Play (Capacitor)
`ios/` and `android/` are native projects that wrap this app. After any web change run `npm run cap:sync`.

- **iOS:** install Xcode from the Mac App Store, then `npm run ios` to open the project.
  Set your Team under *Signing & Capabilities*, run on a simulator or a plugged-in iPhone,
  then *Product → Archive* to upload to App Store Connect. Publishing needs an Apple Developer account.
- **Android:** install Android Studio, then `npm run android` to open the project.
  Run on an emulator or a USB-connected phone, then *Build → Generate Signed App Bundle* for Google Play.
  Publishing needs a Google Play Console account.

Before publishing, change `appId` in `capacitor.config.ts` to a reverse-domain name you own,
and add a privacy policy link (the app stores data only on the device).
App icons and splash screens come from `scripts/icon.svg`; regenerate them with `npm run icons`.
