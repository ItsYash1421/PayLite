package com.genzpay.common.pdf;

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
public class HtmlPdfRenderer {

    private static final Map<String, Integer> FONTS =
            Map.of("Inter-Regular.ttf", 400, "Inter-Medium.ttf", 500, "Inter-SemiBold.ttf", 600, "Inter-Bold.ttf", 700);

    private final String logo = "data:image/png;base64,"
            + Base64.getEncoder().encodeToString(bytes("pdf/genzpay-mark.png"));

    public byte[] render(String html) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        PdfRendererBuilder builder = new PdfRendererBuilder().useFastMode();
        FONTS.forEach((file, weight) -> builder.useFont(() -> stream("pdf/fonts/" + file), "Inter", weight,
                FontStyle.NORMAL, true));
        builder.withHtmlContent(html, null).toStream(out);
        try {
            builder.run();
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
        return out.toByteArray();
    }

    public String logo() {
        return logo;
    }

    public static String template(String path) {
        return new String(bytes(path), StandardCharsets.UTF_8);
    }

    public static String text(String value) {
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
}
