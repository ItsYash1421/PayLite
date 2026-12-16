# Payment receipt

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer
    participant W as Wallet app
    participant S as Backend
    participant DB as Postgres
    participant OS as Phone

    C->>W: History row, then Share or Save PDF on the detail page
    W->>S: GET /payments/{id}/receipt
    S->>DB: payment of this customer, its refunds and events
    alt not this customer's payment
        S-->>W: 404
        W->>C: toast with the error
    else
        S->>S: fill receipt.html, status, amount, IST time, refunds
        S->>S: openhtmltopdf with the Inter fonts
        S-->>W: application/pdf, Cache-Control no-store
        W->>W: write genzpay-receipt-<id>.pdf to the cache folder
        alt Share
            opt Android
                W->>OS: FileShare module, FileProvider uri, ACTION_SEND chooser
            end
            opt iOS
                W->>OS: Share sheet with the file url
            end
            OS->>C: send to any app, print, or save to Files
        else Save PDF
            opt Android
                W->>OS: MediaStore Downloads/GenzPay/Receipts
            end
            opt iOS
                W->>OS: Documents/Receipts, shown in the Files app under GenzPay
            end
            W->>C: toast "Receipt saved to ..."
        end
    end
```

Only the payer can read a receipt: another customer gets 404, a merchant 403 and a call without a token 401. Statements and receipts share one `HtmlPdfRenderer` in `common/pdf`, so both use the same fonts and logo. Covered by `ReceiptIT`.
