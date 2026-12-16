# Architecture

Diagrams are written in Mermaid, so GitHub draws them and they change in the same commit as the code they describe. Every step updates them before it is called done.

## System
| Diagram | Shows |
| --- | --- |
| [System design](system-design.md) | Apps, wallet app structure, backend modules, Postgres, Redis, Razorpay; request path; live events; roles |
| [Data model](data-model.md) | Every table and how they link |
| [Ledger](ledger.md) | Accounts, and the journal each money movement posts |
| [State machines](state-machines.md) | Payment, merchant, payout and invite statuses |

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

## Status
| Part | State |
| --- | --- |
| Backend, merchant dashboard, admin console | Built (steps 1 to 4) |
| Wallet app | Built (step 5), React Native CLI for iOS and Android |
| Outgoing merchant webhooks, reconciliation | Planned (step 6) |
