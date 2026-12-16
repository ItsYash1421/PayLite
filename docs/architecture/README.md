# Architecture

Diagrams are written in Mermaid, so GitHub draws them and they change in the same commit as the code they describe. Every step updates them before it is called done.

## System
| Diagram | Shows |
| --- | --- |
| [System design](system-design.md) | Apps, wallet app structure, backend modules, Postgres, Redis, Razorpay; request path; live events; roles |
| [Data model](data-model.md) | Every table and how they link |
| [Ledger](ledger.md) | Accounts, and the journal each money movement posts |
| [State machines](state-machines.md) | Payment, merchant, payout, invite, reward card, webhook delivery, reconciliation run, app release and on-phone update statuses |

## Flows
| Flow | Shows |
| --- | --- |
| [End to end](flows/end-to-end.md) | The whole journey from merchant sign-up to money in the bank |
| [Sign-in and session](flows/auth-and-session.md) | Sign-up, sign-in, the dashboard session cookie, role routing, and the wallet app's Keychain session and PIN gate |
| [Merchant onboarding](flows/merchant-onboarding.md) | KYC, admin review, approve or reject, handle and QR |
| [Wallet top-up](flows/wallet-top-up.md) | Adding money through Razorpay's native checkout in the app, confirm and webhooks |
| [Wallet payment](flows/wallet-payment.md) | Paying a shop by QR, deep link or handle, the PIN sheet, and the live dashboard update |
| [Refund](flows/refund.md) | Full and partial refunds, with the fee given back |
| [Payout](flows/payout.md) | Withdrawal to the bank through payout clearing |
| [Team invite](flows/team-invite.md) | One-time viewer invite links |
| [Feature flags and home banners](flows/app-config-and-banners.md) | Admin changes flags and banners, phones pick them up with no release |
| [Rewards](flows/rewards.md) | Winning a reward card, revealing it, redeeming coins into the wallet |
| [Spends and pay again](flows/spends.md) | Spends by period or custom dates with categories and shops, and the Pay again row |
| [Payment receipt](flows/payment-receipt.md) | A PDF receipt from payment details, shared or saved on the phone |
| [History and statements](flows/statement-export.md) | History by period, and the wallet statement as a designed PDF or a CSV |
| [Merchant webhooks](flows/merchant-webhooks.md) | Events written with the money change, signed sends, backoff retries, endpoint settings |
| [Reconciliation](flows/reconciliation.md) | The nightly check of records against the ledger and the gateway, and resolving mismatches |
| [Over-the-air app updates](flows/app-updates.md) | Publishing new wallet screens from GenzPay's server, download and switch on the phone, crash fallback and rollback |

## Status
| Part | State |
| --- | --- |
| Backend, merchant dashboard, admin console | Built (steps 1 to 4) |
| Wallet app | Built (step 5), React Native CLI for iOS and Android |
| Feature flags, home banners, rewards, spends | Built (step 6) |
| Outgoing merchant webhooks, reconciliation | Built (step 7) |
| Over-the-air app updates | Built (before step 8) |
| Load test, deploy, demo | Planned (step 8) |
