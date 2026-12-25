# BuyBucket

An e-commerce app for iOS and Android built with Expo (SDK 58), React Native and TypeScript.
It covers the full shopping journey: onboarding and sign-in, a home feed, browsing and search,
product pages, cart and wishlist, checkout with UPI, card and cash on delivery, orders with
tracking, cancellation and returns, and account management. Light and dark themes included.

It runs without a server: an in-app mock backend answers every API call with realistic data
and saves changes on the device. Point `EXPO_PUBLIC_API_BASE_URL` at a real API when it exists.

## Quick start

Requirements: a current Node.js LTS, Yarn 1, and either the
[Expo Go](https://expo.dev/go) app on a phone or an iOS Simulator or Android Emulator.

```bash
yarn install
npx expo start
```

Then scan the QR code with Expo Go (Android) or the Camera app (iOS), or press `i` or `a` to
open a simulator. Every native module the app uses is included in Expo Go, so no build is
needed to try it.

Log in with the demo account, or tap **Use demo account** on the login screen:

| Field | Value |
| --- | --- |
| Email | `demo@buybucket.com` |
| Mobile | `9876543210` |
| Password | `Demo@123` |
| OTP (any flow) | `123456` |

## Scripts

| Command | What it does |
| --- | --- |
| `yarn start` | Starts the dev server (`expo start`). |
| `yarn ios` / `yarn android` | Starts the dev server and opens a simulator or emulator. |
| `yarn lint` | Runs ESLint (`expo lint`), including the React Compiler rules. |
| `yarn typecheck` | Type-checks the project (`tsc --noEmit`). |
| `npx expo-doctor` | Checks dependency versions and app config. |

Add packages with `npx expo install <package>` so versions match the SDK.

## Configuration

Runtime settings come from `EXPO_PUBLIC_*` variables in `.env`, read by
`src/constants/config.ts`. Expo inlines these values into the JavaScript bundle, so they are
public: never put a secret in them. Override values locally in `.env.local` (git-ignored), and
per build environment with [EAS environment variables](https://docs.expo.dev/eas/environment-variables/).
Restart the dev server after changing them.

| Variable | Default | Purpose |
| --- | --- | --- |
| `EXPO_PUBLIC_API_BASE_URL` | `https://api.buybucket.example.com/v1` | REST API base URL, used when the mock is off. |
| `EXPO_PUBLIC_USE_MOCK_API` | `true` | Serve requests from the in-app mock backend. |
| `EXPO_PUBLIC_MOCK_LATENCY_MS` | `550` | Average simulated latency of the mock. |
| `EXPO_PUBLIC_MOCK_FAILURE_RATE` | `0` | Share of mock GET requests (0 to 1) that fail, to test error states. |
| `EXPO_PUBLIC_PAYMENT_PROVIDER` | `mock` | Payment gateway: `mock`, `razorpay` or `stripe`. |
| `EXPO_PUBLIC_RAZORPAY_KEY_ID` | empty | Razorpay key id (publishable). |
| `EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY` | empty | Stripe publishable key. |
| `EXPO_PUBLIC_SUPPORT_EMAIL` | `support@buybucket.example.com` | Shown in Help & Support. |
| `EXPO_PUBLIC_SUPPORT_PHONE` | `1800-123-4567` | Shown in Help & Support. |

## Demo data and test scenarios

The mock catalog has 162 products in 8 categories, with variants, stock levels, reviews,
banners and coupons. Orders, addresses, saved payment methods and notifications persist
across restarts. **Help & Support > Reset demo data** restores the original data and logs out.

| To see | Do this |
| --- | --- |
| Coupons | `WELCOME10`, `FLAT250`, `MEGA15`, `FREESHIP` (each has a minimum order value). |
| A failed UPI payment | Pay with a UPI ID that contains `fail`, for example `test@fail`. |
| A declined card | Card `4000 0000 0000 0002`, or a saved card ending in `0002`. |
| Insufficient funds | Card `4000 0000 0000 9995`. |
| A successful card payment | Any other valid card number, such as `4242 4242 4242 4242`, with a future expiry. |
| Retrying a failed payment | From the failure screen, choose another method; the same order is reused. |
| Delivery limits | Pincode `744101` is not served. `790001` is served but has no cash on delivery. |
| Loading and error states | Set `EXPO_PUBLIC_MOCK_FAILURE_RATE=0.3` and restart. |

Business rules used by both the app and the mock:

- Prices exclude GST. Each product carries its GST slab, and tax is charged on the amount after
  the coupon discount.
- Standard delivery costs ₹40 and is free from ₹499. Express costs ₹99. Same-day costs ₹149, is
  offered in metro pincodes only, and moves to the next day for orders after 2 PM.
- Cash on delivery is available up to ₹50,000 where the pincode allows it. Each line is capped
  at 10 units.
- Unpaid online orders are cancelled automatically after 24 hours.

## Project structure

```
assets/images/          App icon, Android adaptive icon layers, splash image, favicon
scripts/                generate-brand-assets.swift (renders the images above, macOS)
src/
  app/                  Routes (Expo Router). _layout.tsx files define navigators; every other
                        file re-exports a screen from src/screens
    (auth)/             Login, signup, OTP, forgot and reset password
    (app)/(tabs)/       Home, Categories, Wishlist, Cart, Profile
    (app)/...           Product, search, checkout, payment, orders, account screens
  screens/              Screen components, grouped by feature
  components/
    ui/                 Design-system primitives: Button, TextField, Card, BottomSheet, Skeleton...
    home/ product/ cart/ checkout/ orders/ auth/ brand/   Feature components
  navigation/           Custom tab bar, shared stack options, tab helpers
  services/
    api/                Axios client, endpoint map, error normalisation
    payment/            Payment gateway contract and adapters
    mock/               In-app mock backend (router, handlers, seed data, persistence)
    query/              TanStack Query client
    *.service.ts        One service per domain: auth, products, cart, orders, addresses...
  hooks/                Data hooks (hooks/queries) and UI hooks
  store/                Redux Toolkit store: one slice per feature (auth, cart, wishlist, checkout,
                        preferences, history), typed hooks, persistence and listeners
  context/              Theme, toast and app providers
  theme/                Colour tokens, typography, spacing, radii, shadows
  types/ utils/ constants/
```

## Architecture

**Navigation.** Expo Router with file-based routes in `src/app`. The root layout guards the
`(auth)`, onboarding and `(app)` groups with `Stack.Protected`, so logging in or out switches
stacks without manual redirects. Route files stay thin and re-export screens from `src/screens`.
Use `openTab()` from `src/navigation/tabs.ts` to jump to a tab from a pushed screen: it returns
to the existing tab navigator instead of stacking a second one, as `router.navigate` would.

**State.** Server data lives in TanStack Query, with query keys and hooks in `src/hooks/queries`.
Client state lives in a Redux Toolkit store (`src/store`), with one slice per feature.

- Components read state with `useAppSelector` and change it with `useAppDispatch`, for example
  `dispatch(setCartQuantity({ key, quantity }))`. Actions that return a value, such as
  `addToCart` (added, updated or limit reached) and `removeFromCart` (the removed line, for undo),
  are thunks.
- Code outside React, such as the API client, uses `store.getState()` and `store.dispatch()`.
- Side effects that follow state changes use the listener middleware (`startAppListening`):
  clearing account data when the session ends, and pushing cart and wishlist changes to the server.
- `src/store/persistence.ts` saves each slice when it changes and restores it on launch; the
  splash stays up until `state.hydration.done`. The session goes to the device keychain or keystore
  with `expo-secure-store`. The cart, wishlist, checkout choices, preferences and history go to
  AsyncStorage, so the cart and wishlist survive restarts and work offline. To persist a new
  slice, add an entry to `PERSISTED` there.

**API layer.** Screens never call Axios directly; they use the domain services in
`src/services`. The shared client in `src/services/api/client.ts` adds the bearer token,
refreshes an expired access token once (concurrent 401s share one refresh) and retries, signs
the user out if the refresh fails, and normalises every failure into an `ApiError` with a
user-facing message.

**Mock backend.** With `EXPO_PUBLIC_USE_MOCK_API=true`, a custom Axios adapter routes requests
to handlers in `src/services/mock/handlers`. They validate input, enforce auth, apply the same
business rules a server would, and return the same JSON shapes. That makes the mock the API
contract: `src/services/api/endpoints.ts` lists the endpoints and `src/types` the payloads.
Errors use `{ code, message, details }`, where `details` maps form fields to messages.

**Forms.** React Hook Form with Zod schemas. Server-side field errors are mapped back onto the
form fields.

**Theme.** All colours come from semantic tokens in `src/theme/colors.ts`. Every text pairing
meets WCAG AA contrast in both themes. The theme follows the system setting by default, and
users can override it in Profile > Appearance. Styles use `StyleSheet` through a small
`makeStyles` helper.

## Payments

`checkoutService.placeOrderAndPay()` in `src/services/checkout.service.ts` runs every purchase:

1. Create the order on the backend, which recalculates prices.
2. For online payments, create a payment intent (`POST /payments/intents`).
3. Open the configured gateway with that intent (`PaymentGateway.pay()`).
4. Send the gateway result to the backend to verify (`POST /payments/verify`).

Cash on delivery skips steps 2 to 4. Screens only see the outcome: success, failed or
cancelled. A failed or cancelled payment leaves the order awaiting payment, so it can be retried.

### Connecting a payment gateway

The app ships with a mock gateway (`src/services/payment/mockGateway.ts`). To add Razorpay or
Stripe:

1. Install the provider's React Native SDK with `npx expo install`, for example
   `react-native-razorpay` or `@stripe/stripe-react-native`. Both contain native code, so you
   then need a [development build](https://docs.expo.dev/develop/development-builds/introduction/)
   instead of Expo Go.
2. Implement the `PaymentGateway` interface from `src/services/payment/types.ts` in a new file,
   for example `razorpayGateway.ts`. Its `pay()` receives the backend intent, the selected method
   and the customer details. It opens the provider's checkout and returns a `PaymentResult`,
   including the transaction id and signature the provider returns.
3. Register the adapter in the `GATEWAYS` map in `src/services/payment/index.ts`, and set
   `EXPO_PUBLIC_PAYMENT_PROVIDER` and the provider's publishable key.
4. On the server, create the provider order or PaymentIntent in `POST /payments/intents`, and
   verify the signature or payment status in `POST /payments/verify` before marking the order
   paid. Key secrets stay on the server.

When a card is saved, the app sends the API only its brand, last four digits, expiry and holder
name, never the full number. With a real gateway, have the provider SDK tokenise the card and
save that token instead.

## Social login

The Google and Apple buttons call `signInWithProvider()` in `src/services/social.ts`. In mock
mode it simulates the provider and exchanges a placeholder token for a session. To enable real
sign-in:

- **Google:** follow Expo's
  [Google authentication guide](https://docs.expo.dev/guides/google-authentication/). It uses a
  native library such as `@react-native-google-signin/google-signin`, added with
  `npx expo install` and its config plugin, and OAuth client ids from Google Cloud. Native
  libraries need a development build and do not run in Expo Go. Send the ID token it returns.
- **Apple (iOS only):** run `npx expo install expo-apple-authentication`. In `app.json`, add
  `expo-apple-authentication` to `plugins` and set `ios.usesAppleSignIn` to `true`. Show the
  button only when `AppleAuthentication.isAvailableAsync()` resolves to `true`, then call
  `AppleAuthentication.signInAsync()` and send its `identityToken`. On Android, hide the Apple
  button or use Apple's web sign-in.

Pass the token to `authService.socialLogin(provider, token)`. The backend must verify it with the
provider before creating a session.

## Connecting a real backend

1. Implement the endpoints in `src/services/api/endpoints.ts` with the payloads in `src/types`.
   The mock handlers in `src/services/mock/handlers` are a working reference.
2. `/auth/login` and `/auth/social` return a session (`AuthSession`): the user, an access token
   and a refresh token. `/auth/refresh` exchanges a refresh token for new tokens and should
   rotate it.
   - Sign-up takes two calls. `/auth/register` holds the details and sends an OTP to the mobile
     number. `/auth/otp/verify` with purpose `signup` then creates the account and returns the
     session.
   - `/auth/otp/verify` with purpose `login` also returns a session. With purpose
     `reset_password` it returns a reset token, which `/auth/password/reset` takes with the new
     password.
3. Set `EXPO_PUBLIC_USE_MOCK_API=false` and `EXPO_PUBLIC_API_BASE_URL`, then restart.

## Builds

Build and submit in the cloud with [EAS](https://docs.expo.dev/eas/). Before the first build:

1. Add `ios.bundleIdentifier` and `android.package` to `app.json`.
2. Sign in with `npx eas-cli@latest login`, then run `npx eas-cli@latest build:configure`. It
   creates `eas.json` with `development`, `preview` and `production` profiles.
3. The `development` profile builds a development client, which needs
   `npx expo install expo-dev-client` first. You need one once the app uses a native SDK that
   Expo Go lacks, such as a payment gateway.

```bash
npx eas-cli@latest build --profile development --platform ios
npx eas-cli@latest build --profile production --platform all
```

The `ios/` and `android/` folders are generated at build time; configure native behaviour in
`app.json` and config plugins instead of editing them.

The icon, adaptive icon layers, splash image and favicon are rendered from the logo by
`scripts/generate-brand-assets.swift`. Re-run it after changing the logo:

```bash
swift scripts/generate-brand-assets.swift \
  node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/Ionicons.ttf assets/images
```

Expo Go shows the app icon instead of the native splash screen; check the splash in a preview
or production build.

## What is simulated

These parts work end to end against the mock backend and need real services in production:

- Payments go through the mock gateway (see [Payments](#payments)).
- Google and Apple sign-in use placeholder tokens (see [Social login](#social-login)).
- OTPs are not sent; the code is always `123456`.
- Notifications are in-app only; there is no push notification service.
- Order tracking events are generated from the order's age.
