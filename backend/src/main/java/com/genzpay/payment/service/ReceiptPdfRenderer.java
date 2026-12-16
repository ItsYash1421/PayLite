package com.genzpay.payment.service;

import static com.genzpay.common.pdf.HtmlPdfRenderer.text;

import com.genzpay.common.money.Money;
import com.genzpay.common.pdf.HtmlPdfRenderer;
import com.genzpay.payment.api.PaymentResponse;
import com.genzpay.payment.api.RefundResponse;
import com.genzpay.payment.domain.PaymentKind;
import com.genzpay.payment.domain.PaymentStatus;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Component;

@Component
public class ReceiptPdfRenderer {

    private static final DateTimeFormatter WHEN = DateTimeFormatter.ofPattern("d MMM yyyy, h:mm a", Locale.ENGLISH);
    private static final DateTimeFormatter ZONE = DateTimeFormatter.ofPattern("zzz", Locale.ENGLISH);

    private final String template = HtmlPdfRenderer.template("payment/receipt.html");
    private final HtmlPdfRenderer renderer;

    public ReceiptPdfRenderer(HtmlPdfRenderer renderer) {
        this.renderer = renderer;
    }

    public byte[] render(Receipt receipt) {
        return renderer.render(html(receipt));
    }

    String html(Receipt receipt) {
        PaymentResponse payment = receipt.detail().payment();
        boolean topUp = payment.kind() == PaymentKind.WALLET_TOP_UP;
        return template
                .replace("{{logo}}", renderer.logo())
                .replace("{{generated}}", text(when(receipt.generatedAt(), receipt.zone())))
                .replace("{{statusClass}}", statusClass(payment.status()))
                .replace("{{status}}", statusLabel(payment.status()))
                .replace("{{amount}}", (topUp ? "+" : "") + Money.ofPaise(payment.amountPaise()).display())
                .replace("{{headline}}", text(topUp ? "Added to your GenzPay wallet" : "Paid to " + merchant(payment)))
                .replace("{{rows}}", rows(receipt, topUp))
                .replace("{{refunds}}", refunds(receipt));
    }

    private static String rows(Receipt receipt, boolean topUp) {
        PaymentResponse payment = receipt.detail().payment();
        List<String[]> rows = new ArrayList<>();
        rows.add(new String[] {topUp ? "Added on" : "Paid on",
                when(payment.createdAt(), receipt.zone()) + " " + ZONE.format(payment.createdAt().atZone(receipt.zone()))});
        if (!topUp) {
            rows.add(new String[] {"Paid to", merchant(payment)});
        }
        rows.add(new String[] {topUp ? "Paid with" : "Paid from", topUp ? "Razorpay (test mode)" : "GenzPay wallet"});
        rows.add(new String[] {"Account holder", receipt.holderName(), receipt.holderEmail()});
        if (payment.description() != null && !payment.description().isBlank()) {
            rows.add(new String[] {"Note", payment.description()});
        }
        if (payment.refundedPaise() > 0) {
            rows.add(new String[] {"Refunded to wallet", Money.ofPaise(payment.refundedPaise()).display()});
        }
        if (payment.failureMessage() != null) {
            rows.add(new String[] {"Reason", payment.failureMessage()});
        }
        rows.add(new String[] {"Transaction ID", payment.id().toString()});
        if (payment.gatewayPaymentId() != null) {
            rows.add(new String[] {"Gateway reference", payment.gatewayPaymentId()});
        }
        StringBuilder html = new StringBuilder();
        for (String[] row : rows) {
            html.append("<tr><td class=\"key\">").append(text(row[0])).append("</td><td class=\"val\">")
                    .append(text(row[1]));
            if (row.length > 2) {
                html.append("<div class=\"hint\">").append(text(row[2])).append("</div>");
            }
            html.append("</td></tr>");
        }
        return html.toString();
    }

    private static String refunds(Receipt receipt) {
        List<RefundResponse> refunds = receipt.detail().refunds();
        if (refunds.isEmpty()) {
            return "";
        }
        StringBuilder html = new StringBuilder("<div class=\"section\">Refunds</div><table class=\"details\">");
        for (RefundResponse refund : refunds) {
            html.append("<tr><td class=\"key\">").append(text(when(refund.createdAt(), receipt.zone())))
                    .append("<div class=\"hint\">").append(text(refund.reason())).append("</div></td><td class=\"val in\">+")
                    .append(text(refund.amountDisplay())).append("</td></tr>");
        }
        return html.append("</table>").toString();
    }

    private static String merchant(PaymentResponse payment) {
        return payment.merchantName() == null ? "a GenzPay merchant" : payment.merchantName();
    }

    private static String when(Instant at, ZoneId zone) {
        return WHEN.format(at.atZone(zone)).replace("AM", "am").replace("PM", "pm");
    }

    private static String statusLabel(PaymentStatus status) {
        return switch (status) {
            case SUCCEEDED -> "Successful";
            case FAILED -> "Failed";
            case PARTIALLY_REFUNDED -> "Partly refunded";
            case REFUNDED -> "Refunded";
            case CREATED, PENDING -> "Pending";
        };
    }

    private static String statusClass(PaymentStatus status) {
        return switch (status) {
            case SUCCEEDED -> "ok";
            case FAILED -> "bad";
            case PARTIALLY_REFUNDED, REFUNDED -> "info";
            case CREATED, PENDING -> "wait";
        };
    }
}
