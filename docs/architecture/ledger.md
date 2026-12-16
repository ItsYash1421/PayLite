# Ledger

Every movement of money is one journal whose postings sum to zero. Balances are never stored: an account's balance is the sum of its postings. A posting stores debits as positive paise and credits as negative paise.

## Accounts

```mermaid
flowchart LR
    subgraph users["Per user or merchant"]
        wallet["CUSTOMER_WALLET<br/>credit-normal<br/>can't go negative"]
        settlement["MERCHANT_SETTLEMENT<br/>credit-normal<br/>can't go negative"]
    end
    subgraph system["System, one each"]
        clearing["GATEWAY_CLEARING<br/>debit-normal<br/>money held at Razorpay and the bank"]
        fees["FEES<br/>credit-normal<br/>GenzPay's 2% revenue"]
        payout["PAYOUT_CLEARING<br/>credit-normal<br/>payouts on their way to banks"]
        rewards["REWARDS<br/>debit-normal<br/>coins GenzPay has paid out"]
    end
```

Before posting to an account that can't go negative, the ledger locks its row (`SELECT … FOR UPDATE`) and checks the balance. Two parallel spends on one wallet therefore run one after the other, and the second fails with `INSUFFICIENT_FUNDS` if the money is gone.

## How money moves

```mermaid
flowchart LR
    rzp(["Razorpay"]) -->|"1 top-up"| wallet["Customer wallet"]
    wallet -->|"2 payment, net 98%"| settlement["Merchant settlement"]
    wallet -->|"2 payment, fee 2%"| fees["Fees"]
    settlement -->|"3 refund"| wallet
    fees -->|"3 refund, fee share back"| wallet
    settlement -->|"4 payout requested"| pc["Payout clearing"]
    pc -->|"5 bank confirms"| bank(["Bank"])
    rewards["Rewards"] -->|"6 coins redeemed"| wallet
```

## Journals

| # | Journal type | Reference | Debit | Credit |
| --- | --- | --- | --- | --- |
| 1 | `WALLET_TOP_UP` | `payment:<id>` | `GATEWAY_CLEARING` amount | `CUSTOMER_WALLET` amount |
| 2 | `WALLET_PAYMENT` | `payment:<id>` | `CUSTOMER_WALLET` amount | `MERCHANT_SETTLEMENT` amount − fee, `FEES` fee |
| 3 | `REFUND` | `refund:<id>` | `MERCHANT_SETTLEMENT` refund − fee share, `FEES` fee share | `CUSTOMER_WALLET` refund |
| 4 | `PAYOUT` | `payout:<id>` | `MERCHANT_SETTLEMENT` amount | `PAYOUT_CLEARING` amount |
| 5 | `PAYOUT_SETTLEMENT` | `payout-settlement:<id>` | `PAYOUT_CLEARING` amount | `GATEWAY_CLEARING` amount |
| 6 | `REWARD_REDEMPTION` | `coins:<redemption id>` | `REWARDS` coins × 10 paise | `CUSTOMER_WALLET` same amount |

The reference is unique, so the same business event can never be posted twice (`409 DUPLICATE_REFERENCE`).

Coins are not money until they are redeemed. Revealing a reward card posts nothing; it only changes the card. Redeeming locks the customer's wallet row, checks the coin balance (revealed coins minus redeemed coins), saves the redemption and posts journal 6 in the same transaction. `REWARDS` is debit-normal and only grows: its balance is what GenzPay has spent on rewards so far.

## Worked example

A customer adds ₹1,000, pays a café ₹500, gets ₹100 back, and the café withdraws ₹200.

| After | Wallet | Café settlement | Fees | Payout clearing | Gateway clearing |
| --- | ---: | ---: | ---: | ---: | ---: |
| Top-up ₹1,000 | 1,000 | 0 | 0 | 0 | 1,000 |
| Pay ₹500 (fee ₹10) | 500 | 490 | 10 | 0 | 1,000 |
| Refund ₹100 (fee share ₹2) | 600 | 392 | 8 | 0 | 1,000 |
| Withdraw ₹200 | 600 | 192 | 8 | 200 | 1,000 |
| Bank pays ₹200 | 600 | 192 | 8 | 0 | 800 |

In every row, the credit-normal accounts add up to the gateway clearing balance: what customers, merchants and GenzPay hold equals what sits with Razorpay and the bank. Once coins are redeemed the sum becomes gateway clearing plus `REWARDS`: the extra money in wallets is exactly what GenzPay paid for rewards.
