# GenzPay wallet app

The customer app: sign up, set a payment PIN, add money through Razorpay's native checkout (test mode), pay a shop by QR, deep link or handle, pay again in one tap, win reward cards and turn coins into wallet money, see spends by period or by any dates as charts, see every payment with its timeline, and share or save a PDF receipt for any payment. A full-width illustrated cover and a row of image banners on Home, whether each shows one banner or a carousel, and every feature flag come from the backend, so the admin console changes the app without a release. Bare React Native CLI (no Expo), TypeScript strict, iOS and Android.

| Home | Spends | Reward won | Rewards | Pay |
| --- | --- | --- | --- | --- |
| ![Home](../docs/screenshots/wallet-home.jpg) | ![Spends](../docs/screenshots/wallet-spends.jpg) | ![Reward won](../docs/screenshots/wallet-reward-won.jpg) | ![Rewards](../docs/screenshots/wallet-rewards.jpg) | ![Pay](../docs/screenshots/wallet-pay.jpg) |

| Cover off | Image banners | Flags off | Camera off | PIN |
| --- | --- | --- | --- | --- |
| ![Home without the cover](../docs/screenshots/wallet-home-no-cover.jpg) | ![Image banners under the actions](../docs/screenshots/wallet-home-strips.jpg) | ![Scan and Spends switched off](../docs/screenshots/wallet-flags-off.jpg) | ![Camera permission banner](../docs/screenshots/wallet-camera-off.jpg) | ![PIN sheet](../docs/screenshots/wallet-pin-sheet.jpg) |

| Receipt | History | Pay again | Statement | Statement PDF | Home scrolled | Custom dates |
| --- | --- | --- | --- | --- | --- | --- |
| ![Receipt](../docs/screenshots/wallet-payment-success.jpg) | ![History](../docs/screenshots/wallet-history.jpg) | ![Pay again with one shop](../docs/screenshots/wallet-pay-again.jpg) | ![Download statement](../docs/screenshots/wallet-statement-sheet.jpg) | ![Statement PDF](../docs/screenshots/wallet-statement-pdf.jpg) | ![Avatar and coins pinned on scroll](../docs/screenshots/wallet-home-pinned.jpg) | ![Custom dates](../docs/screenshots/wallet-date-range.jpg) |

| Launch | Balance hidden | Share receipt | Dark | App icon | Android dates | Android statement |
| --- | --- | --- | --- | --- | --- | --- |
| ![Launch](../docs/screenshots/wallet-launch.jpg) | ![Balance hidden](../docs/screenshots/wallet-balance-hidden.jpg) | ![Share receipt](../docs/screenshots/wallet-share-receipt.jpg) | ![Home dark](../docs/screenshots/wallet-home-dark.jpg) | ![App icon](../docs/screenshots/wallet-app-icon.jpg) | ![History by custom dates on Android](../docs/screenshots/wallet-android-history-range.jpg) | ![Statement PDF on Android](../docs/screenshots/wallet-android-statement.jpg) |

| Share a receipt | Receipt PDF | Receipt saved on Android | Spends by custom dates | Android spends |
| --- | --- | --- | --- | --- |
| ![Share sheet with the receipt PDF](../docs/screenshots/wallet-receipt-share.jpg) | ![Payment receipt PDF](../docs/screenshots/wallet-receipt-pdf.jpg) | ![Receipt saved to Downloads on Android](../docs/screenshots/wallet-android-receipt-saved.jpg) | ![Spends by week for custom dates](../docs/screenshots/wallet-spends-custom.jpg) | ![Spends for custom dates on Android](../docs/screenshots/wallet-android-spends-custom.jpg) |

More in [docs/screenshots](../docs/screenshots), including dark mode, the Razorpay checkout and the error states.

## Remote config

`GET /api/v1/app/config` returns the feature flags, the banners picked for this customer and the layout of each banner place. The app refetches it every minute and each time it comes back to the foreground.

| Flag | When it is off |
| --- | --- |
| `SCAN_PAY` | No Scan tab or quick action; Scan and Pay show a paused screen; the server refuses payments |
| `ADD_MONEY` | No Add money action; the screen shows paused; the server refuses top-ups |
| `PAY_AGAIN` | Home shows recent activity instead of Pay again |
| `REWARDS` | No coins chip, Rewards action or reward cards; new payments win no card |
| `SPENDS` | No Spends tab |
| `HOME_BANNERS` | No banner strip under the quick actions |
| `HOME_HERO` | No cover; Home starts with a plain header |

Banners are covers (`HERO`) or strips (`STRIP`). Each carries a title, body, an uploaded creative (or an https image, or one of the app's drawn artworks for strips), a tone, an optional target, an audience (everyone, no payments yet, has payments, has coins), dates and a priority. Covers sit full width behind the status bar with the greeting and coins chip on top, and the balance card overlaps their lower edge. Strips are wide image cards with a peek of the next one. Images come from `GET /api/v1/banner-images/{id}` and are cached for a year. A banner whose target feature is off doesn't open anything.

The console's Layout on Home card sets each place to one banner or a carousel, how often a carousel moves (or swipe only) and how many banners it holds. With one banner the app shows it without dots and never moves it.

## Over-the-air updates

Release builds can switch to new JavaScript and images downloaded from GenzPay, without a store release. Debug builds always load from Metro.

```bash
npm run publish-update -- --platform android --message "What changed"
npm run publish-update -- --platform ios --message "What changed" --mandatory
```

The script reads `GENZPAY_ADMIN_EMAIL` and `GENZPAY_ADMIN_PASSWORD` from the repo's `.env`, and `GENZPAY_API_URL` from the shell (default `http://localhost:8080`). An update only reaches phones on the same app version (`versionName` on Android, `MARKETING_VERSION` on iOS); a new store build ignores older downloads.

On the phone, `features/app-update` checks on open and on return to the foreground, downloads into `Documents/ota/releases/{id}`, checks every file's SHA-256 and stages the release. The native loader (`android/.../update/UpdatableBundleLoader.kt`, `ios/GenzPay/Update/UpdateBoot.swift`) loads it on the next launch, or at once after **Restart now** for a mandatory update, and drops it if it crashes before the first screen. Profile shows the running update, for example `GenzPay 1.0 · update 3`. Roll an update back in the admin console under App updates.

## Look and motion

Minimal and light-first, with one navy card for the balance and cyan used only for the main action. The banner creatives are the one place for rich illustration. The logo and its files are in [docs/brand](../docs/brand).

| Where | What moves |
| --- | --- |
| Home | Sections rise in one after another; the balance counts up to its value and counts again when it changes; the eye hides it |
| Buttons and tiles | Spring down on press and back on release |
| Tab bar | A pill springs across to the selected tab and its icon pops; Scan sits raised in the middle |
| Home cover | Swipes page by page and auto-advances on the timer set in the console; each cover zooms in slowly while it shows; images fade in |
| Home banners | Wide image cards swipe with a peek of the next and auto-advance on the console's timer; the dots stretch to show where you are |
| Reward cards | A striped navy card flips over to a white card with the coins won, the shop and the payment, with a success buzz; the coin total and the progress to the next redemption count up |
| Spends | Bars grow in one after another; tap a bar for that day or month |
| PIN | Each dot pops as it fills; keys tap lightly; a wrong PIN shakes with an error buzz |
| Sheets and toasts | Slide in on a spring; success and error toasts buzz |
| Payment result | Green disc springs in, the check draws itself, a ripple goes out, the amount counts up, then the receipt rises in; a failure shows a red cross and shakes |

Spring settings live in `src/theme/tokens.ts` (`motion`), haptics in `src/lib/haptics.ts` (react-native-haptic-feedback). With Reduce Motion on, the animations jump to their end state and the count-up shows the final amount.

## Stack

| Concern | Library |
| --- | --- |
| Navigation | React Navigation 7 (native stack, bottom tabs), `genzpay://pay` deep links |
| Server state | TanStack Query 5 |
| Animation | Reanimated 4 with worklets |
| Session | `react-native-keychain` (Keychain on iOS, Keystore on Android) |
| Payments | `react-native-razorpay` native checkout |
| QR scanning | `react-native-camera-kit` |
| Icons and type | `react-native-svg`, Inter |

## Run it

The backend has to be running first (see [backend/README.md](../backend/README.md)). Adding money needs the Razorpay test gateway, so start the backend with `GATEWAY_PROVIDER=razorpay` and your `rzp_test_` keys in `.env`. With `simulated` everything else works, and Add money says it isn't available.

```bash
npm install
cd ios && bundle install && bundle exec pod install && cd ..
npm start
```

In a second terminal:

```bash
npm run ios
```

```bash
npm run android
```

- If port 8081 is taken by another Metro, run `npm start -- --port 8088` and `npm run ios -- --port 8088` (`npm run android -- --port 8088` on Android).
- The Android emulator reaches the backend at `10.0.2.2:8080`; iOS uses `localhost:8080` (`src/lib/config.ts`).
- Sign in with a seeded customer (`node scripts/seed-demo.mjs` creates `demo-customer-1@genzpay.test` and more; the password and PIN are in that script) or create a new account in the app.
- In Razorpay test mode, Netbanking opens a demo bank page where you choose Success or Failure.
- To try a deep link on the simulator: `xcrun simctl openurl booted "genzpay://pay?pa=<handle>%40genzpay"`.

## Checks

```bash
npx tsc --noEmit
npm run lint
npm test
```

## Layout

```
src/
├── app/            App.tsx, navigation, deep links
├── components/ui/  Button, Card, Input, AmountText, Avatar, Badge, Sheet, ListItem,
│                   EmptyState, Skeleton, Toast, PinPad, QueryView, Screen ...
├── features/       auth · pin · wallet · pay · top-up · history · profile
├── lib/            api client, idempotency keeper, formatters, QR parser
└── theme/          tokens (light and dark), ThemeProvider
```

Flows and diagrams: [sign-in](../docs/architecture/flows/auth-and-session.md), [top-up](../docs/architecture/flows/wallet-top-up.md), [payment](../docs/architecture/flows/wallet-payment.md), [system design](../docs/architecture/system-design.md).
