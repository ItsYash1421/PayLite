package com.genzpay.statement.service;

import static com.genzpay.common.pdf.HtmlPdfRenderer.text;

import com.genzpay.common.pdf.HtmlPdfRenderer;
import org.springframework.stereotype.Component;

@Component
public class StatementPdfRenderer {

    private final String template = HtmlPdfRenderer.template("statement/statement.html");
    private final HtmlPdfRenderer renderer;

    public StatementPdfRenderer(HtmlPdfRenderer renderer) {
        this.renderer = renderer;
    }

    public byte[] render(Statement statement) {
        return renderer.render(html(statement));
    }

    String html(Statement statement) {
        return template
                .replace("{{logo}}", renderer.logo())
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
}
