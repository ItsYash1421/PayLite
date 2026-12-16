# GenzPay wallet app

The customer app: sign up, set a payment PIN, add money through Razorpay's native checkout (test mode), pay a shop by QR, deep link or handle, and see every payment with its timeline. Bare React Native CLI (no Expo), TypeScript strict, iOS and Android.

| Home | Pay | PIN | Receipt | History |
| --- | --- | --- | --- | --- |
| ![Home](../docs/screenshots/wallet-home.jpg) | ![Pay](../docs/screenshots/wallet-pay.jpg) | ![PIN sheet](../docs/screenshots/wallet-pin-sheet.jpg) | ![Receipt](../docs/screenshots/wallet-payment-success.jpg) | ![History](../docs/screenshots/wallet-history.jpg) |

More in [docs/screenshots](../docs/screenshots), including dark mode, the Razorpay checkout and the error states.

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
