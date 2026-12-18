# Rootinerary

**A plant guide and care notebook that starts with where you live.**

Type your city, area or full address, and Rootinerary reads five years of real weather records for that place. It then suggests plants that will actually cope with your climate, your light, your humidity and how often you check on them. Once you save a few, it builds a calm two week care plan around the days you're actually home.

**[Open the live app](https://yashkumar024.github.io/rootinerary-prototype/)** · [iPhone style preview](https://yashkumar024.github.io/rootinerary-prototype/?platform=ios)

<p>
  <img src="docs/screenshots/1-welcome.jpg" width="200" alt="Welcome screen with a monstera photo and the words Grow, Bloom, Thrive">
  <img src="docs/screenshots/2-discover.jpg" width="200" alt="Discover screen showing plants suited to the user's place">
  <img src="docs/screenshots/3-plant.jpg" width="200" alt="Hibiscus plant page with watering, light and care level">
</p>
<p>
  <img src="docs/screenshots/4-why-it-fits.jpg" width="200" alt="Reasons a Boston fern fits the user's setup, with a humidity caution">
  <img src="docs/screenshots/5-planner.jpg" width="200" alt="Care planner showing today's watering tasks">
  <img src="docs/screenshots/6-iphone-style.jpg" width="200" alt="The same Discover screen styled for iPhone">
</p>

## The problem

Most plant apps hand you the same list of "easy houseplants", whether you live in a humid coastal city or a flat in Berlin with the heating on. Their care advice is just as generic: water every 7 days, all year, everywhere. People follow that, the plant struggles, and they decide they're bad with plants.

The real questions are local ones. Will this survive on my balcony in January? Is my flat too dry for it? Can I keep it alive if I only check on it at weekends?

## What it does

1. **Asks where you live, in your own words.** A city, a neighbourhood or a full address all work. The place is matched with OpenStreetMap, and its climate comes from five years of daily weather records (temperature, rain and humidity).
2. **Works out your hardiness zone, climate and seasons.** The hardiness zone comes from the average of each year's coldest night over 30 years, the same measure the USDA zone map uses. Each place is also put into one of seven climates, including "cold all year" for places like Antarctica where nothing grows outside. For warm places, seasons come from that place's own rainfall, so the monsoon lands in the right months for Mumbai and the rainy season lands in October to December for Chennai.
3. **Scores every plant against your setup.** Space, light, hardiness, summer heat, humidity, how often you check in, and size. Each plant gets a plain reason for why it fits, and a caution when something is a stretch.
4. **Turns saved plants into a care plan.** Watering changes with the season, and tasks move to the days you said you're around.

## Design decisions

**Location is typed, not tracked.** The first version offered preset cities, which left out anyone not on the list, so it became a single question: "Where do you live?" Using your current location is offered, but only when you tap it, and only what you type (or your position, if you choose) is ever sent anywhere.

**Outdoor suggestions follow hardiness zones, not guesses.** Each plant carries the zone range published by NC State Extension (or Missouri Botanical Garden, University of Florida and Cornell where NC State has no page), and each place gets its own zone from weather records. Plants in pots get up to two zones of extra margin, because potted roots freeze far more easily than roots in the ground, as Penn State and Illinois Extension advise. Frost tender plants are never suggested outside where most winters bring frost, cool-climate plants are kept out of tropical heat, and places with no warm month get no outdoor suggestions at all. Tests check every plant against every zone from −45 °C to tropical.

**Humidity matters more than plant apps admit.** Aloe and a Boston fern can both "like bright light", but only one survives a centrally heated flat in winter. Indoor air is estimated from the climate (heating dries the air, so cold winter climates count as dry indoors) and from the driest month in the weather records. You can override it if you run a humidifier.

**Calm, not guilt.** No streaks, no red overdue badges, no push notifications. Tasks say "Check the soil first", because a fixed schedule is a guess, and missing a day is fine. "Later" moves a task to your next check-in instead of marking it late.

**Your data stays on your phone.** No account, no server and no analytics. Everything is saved in the browser or the app on your device.

**Honest about what's sample data.** The Shops tab shows how finding a plant nearby would work, using clearly labelled sample shops. Real stock would need a partner feed, so the app doesn't pretend.

**Feels native on iPhone.** When it runs as the iOS app, it follows Apple's Human Interface Guidelines: the system font and text sizes, a glass tab bar with labels, 44 point touch targets, iOS switches and haptics. Android and the web keep the brand look.

## Under the hood

- **React 19, TypeScript and Vite.** No UI library; components and the plant fit logic are hand written.
- **Capacitor** wraps the same code as native iOS and Android projects, and it's also an installable web app with an offline cache.
- **Free, keyless data.** OpenStreetMap Nominatim for place search (only on submit, per its usage policy) and Open-Meteo for weather history. No API keys, no backend.
- **Tested logic.** Vitest covers hardiness zones for every plant across every zone, climate classification, season detection, humidity scoring, watering intervals and the care schedule (`npm test`).
- **Accessible.** Keyboard and screen reader friendly, visible focus, a skip link, focus moved to each new page heading, labelled photos, and support for Reduce Motion and Reduce Transparency.

| Where | What |
|---|---|
| `src/lib/placeLookup.ts` | Place search, weather records, climate and season detection |
| `src/lib/care.ts` | Plant fit scoring and the single watering interval used everywhere |
| `src/lib/schedule.ts` | The two week care plan around your check-in days |
| `src/lib/platform.ts`, `src/ios.css` | iPhone styling and haptics |
| `src/data/` | 25 plants with hardiness zones, seven climates, sample shops, photo credits |

## What I'd do next

- Real local reminders (opt in), using the phone's own notifications
- A light journal with photos of your own plants over time
- More plants, starting with the most searched ones per region
- Partnering with real nurseries for live stock, replacing the sample shops

## Run it

```bash
npm install
npm run dev      # http://127.0.0.1:5183
npm test         # logic tests
npm run deploy   # publish to GitHub Pages
```

Add `?platform=ios` to the address to preview the iPhone styling in any browser.

### Native apps

`ios/` and `android/` are Capacitor projects. After any web change, run `npm run cap:sync`.

- **iOS:** install Xcode, then `npm run ios`. Set your team under Signing & Capabilities, and use Product, Archive to upload to App Store Connect.
- **Android:** install Android Studio, then `npm run android`, and use Build, Generate Signed App Bundle for Google Play.

Before publishing, change `appId` in `capacitor.config.ts` to a reverse domain name you own, and add a privacy policy link. App icons come from `scripts/icon.svg` (`npm run icons`).

## Credits

Plant photos are from Unsplash photographers, used under the [Unsplash License](https://unsplash.com/license). Each one is credited in the app and listed in [public/photos/CREDITS.md](public/photos/CREDITS.md). Place search by [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, and weather data by [Open-Meteo](https://open-meteo.com/). Hardiness zones come from the NC State Extension Plant Toolbox, Missouri Botanical Garden, University of Florida IFAS and Cornell Botanic Gardens, with cold limits checked against Wikipedia.
