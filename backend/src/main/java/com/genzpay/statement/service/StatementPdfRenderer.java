package com.genzpay.statement.service;

import com.openhtmltopdf.outputdevice.helper.BaseRendererBuilder.FontStyle;
import com.openhtmltopdf.pdfboxout.PdfRendererBuilder;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Map;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;

@Component
public class StatementPdfRenderer {

    private static final Map<String, Integer> FONTS =
            Map.of("Inter-Regular.ttf", 400, "Inter-Medium.ttf", 500, "Inter-SemiBold.ttf", 600, "Inter-Bold.ttf", 700);

    private final String template = read("statement/statement.html");
    private final String logo = "data:image/png;base64,"
            + Base64.getEncoder().encodeToString(bytes("statement/genzpay-mark.png"));

    public byte[] render(Statement statement) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        PdfRendererBuilder builder = new PdfRendererBuilder().useFastMode();
        FONTS.forEach((file, weight) -> builder.useFont(() -> stream("statement/fonts/" + file), "Inter", weight,
                FontStyle.NORMAL, true));
        builder.withHtmlContent(html(statement), null).toStream(out);
        try {
            builder.run();
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
        return out.toByteArray();
    }

    String html(Statement statement) {
        return template
                .replace("{{logo}}", logo)
                .replace("{{period}}", text(StatementText.period(statement.range())))
                .replace("{{holderName}}", text(statement.holderName()))
                .replace("{{holderEmail}}", text(statement.holderEmail()))
                .replace("{{walletReference}}", text(statement.walletReference()))
                .replace("{{generated}}", text(StatementText.generated(statement.generatedAt(), statement.zone())))
                .replace("{{zone}}", text(StatementText.zone(statement.generatedAt(), statement.zone())))
                .replace("{{opening}}", StatementText.rupees(statement.openingPaise()))
                .replace("{{moneyIn}}", StatementText.rupees(statement.moneyInPaise()))
                .replace("{{moneyOut}}", StatementText.rupees(statement.moneyOutPaise()))
                .replace("{{closing}}", StatementText.rupees(statement.closingPaise()))
                .replace("{{count}}", Integer.toString(statement.lines().size()))
                .replace("{{transactions}}", transactions(statement));
    }

    private static String transactions(Statement statement) {
        if (statement.lines().isEmpty()) {
            return "<div class=\"empty\">No money moved in or out of your wallet in this period.</div>";
        }
        StringBuilder rows = new StringBuilder("""
                <table class="tx"><thead><tr>
                <th class="date">Date</th><th>Details</th><th class="ref">Reference</th>
                <th class="num money">Money in</th><th class="num money">Money out</th><th class="num balance">Balance</th>
                </tr></thead><tbody>
                """);
        rows.append(edge(StatementText.shortDate(statement.range().start(statement.zone()), statement.zone()), "Opening balance",
                StatementText.rupees(statement.openingPaise())));
        for (StatementLine line : statement.lines()) {
            rows.append("<tr><td class=\"date\">")
                    .append(text(StatementText.shortDate(line.at(), statement.zone())))
                    .append("<div class=\"time\">").append(text(StatementText.time(line.at(), statement.zone())))
                    .append("</div></td><td><div class=\"what\">").append(text(line.title()))
                    .append("</div><div class=\"kind\">").append(text(line.kind().label()))
                    .append("</div></td><td class=\"ref\">").append(text(line.reference()))
                    .append("</td><td class=\"num money in\">")
                    .append(line.creditPaise() > 0 ? "+" + StatementText.rupees(line.creditPaise()) : "")
                    .append("</td><td class=\"num money out\">")
                    .append(line.debitPaise() > 0 ? "&#8722;" + StatementText.rupees(line.debitPaise()) : "")
                    .append("</td><td class=\"num balance\">").append(StatementText.rupees(line.balancePaise()))
                    .append("</td></tr>");
        }
        rows.append("<tr class=\"total\"><td></td><td>Closing balance</td><td></td><td class=\"num money in\">+")
                .append(StatementText.rupees(statement.moneyInPaise()))
                .append("</td><td class=\"num money out\">&#8722;").append(StatementText.rupees(statement.moneyOutPaise()))
                .append("</td><td class=\"num balance\">").append(StatementText.rupees(statement.closingPaise()))
                .append("</td></tr></tbody></table>");
        return rows.toString();
    }

    private static String edge(String date, String label, String balance) {
        return "<tr class=\"edge\"><td class=\"date\">" + text(date) + "</td><td>" + label
                + "</td><td></td><td></td><td></td><td class=\"num balance\">" + balance + "</td></tr>";
    }

    private static String text(String value) {
        return value == null ? "" : HtmlUtils.htmlEscape(value, StandardCharsets.UTF_8.name());
    }

    private static InputStream stream(String path) {
        try {
            return new ClassPathResource(path).getInputStream();
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }

    private static byte[] bytes(String path) {
        try (InputStream in = stream(path)) {
            return in.readAllBytes();
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }

    private static String read(String path) {
        return new String(bytes(path), StandardCharsets.UTF_8);
    }
}
