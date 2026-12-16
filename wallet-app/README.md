# GenzPay wallet app

The customer app: sign up, set a payment PIN, add money through Razorpay's native checkout (test mode), pay a shop by QR, deep link or handle, pay again in one tap, win reward cards and turn coins into wallet money, see spends by period as charts, and see every payment with its timeline. Home banners and feature flags come from the backend, so the admin console changes the app without a release. Bare React Native CLI (no Expo), TypeScript strict, iOS and Android.

| Home | Spends | Reward won | Rewards | Pay |
| --- | --- | --- | --- | --- |
| ![Home](../docs/screenshots/wallet-home.jpg) | ![Spends](../docs/screenshots/wallet-spends.jpg) | ![Reward won](../docs/screenshots/wallet-reward-won.jpg) | ![Rewards](../docs/screenshots/wallet-rewards.jpg) | ![Pay](../docs/screenshots/wallet-pay.jpg) |

| Flags off | Camera off | PIN | Receipt | History |
| --- | --- | --- | --- | --- |
| ![Scan and Spends switched off](../docs/screenshots/wallet-flags-off.jpg) | ![Camera permission banner](../docs/screenshots/wallet-camera-off.jpg) | ![PIN sheet](../docs/screenshots/wallet-pin-sheet.jpg) | ![Receipt](../docs/screenshots/wallet-payment-success.jpg) | ![History](../docs/screenshots/wallet-history.jpg) |

| Launch | Balance hidden | Share receipt | Dark | App icon |
| --- | --- | --- | --- | --- |
| ![Launch](../docs/screenshots/wallet-launch.jpg) | ![Balance hidden](../docs/screenshots/wallet-balance-hidden.jpg) | ![Share receipt](../docs/screenshots/wallet-share-receipt.jpg) | ![Home dark](../docs/screenshots/wallet-home-dark.jpg) | ![App icon](../docs/screenshots/wallet-app-icon.jpg) |

More in [docs/screenshots](../docs/screenshots), including dark mode, the Razorpay checkout and the error states.

## Remote config

`GET /api/v1/app/config` returns the feature flags and the banners picked for this customer. The app refetches it every minute and each time it comes back to the foreground.

| Flag | When it is off |
| --- | --- |
| `SCAN_PAY` | No Scan tab or quick action; Scan and Pay show a paused screen; the server refuses payments |
| `ADD_MONEY` | No Add money action; the screen shows paused; the server refuses top-ups |
| `PAY_AGAIN` | Home shows recent activity instead of Pay again |
| `REWARDS` | No coins chip, Rewards action or reward cards; new payments win no card |
| `SPENDS` | No Spends tab |
| `HOME_BANNERS` | No banner carousel |

Banners carry a title, body, one of the app's drawn artworks (or an https image), a tone, an optional button target, an audience (everyone, no payments yet, has payments, has coins), dates and a priority. A button whose feature is off is hidden.

## Look and motion

Minimal and light-first, with one navy card for the balance and cyan used only for the main action. The logo and its files are in [docs/brand](../docs/brand).

| Where | What moves |
| --- | --- |
| Home | Sections rise in one after another; the balance counts up to its value and counts again when it changes; the eye hides it |
| Buttons and tiles | Spring down on press and back on release |
| Tab bar | A pill springs across to the selected tab and its icon pops; Scan sits raised in the middle |
| Home banners | Swipe or auto-advance every 5 seconds; the dots stretch to show where you are |
| Reward cards | A locked card flips over to show its coins, with a success buzz; the coin total counts up |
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

- If port 8081 is taken by another Metro, run `npm start -- --port 8088` and `npm run ios -- --port 8088`.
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
