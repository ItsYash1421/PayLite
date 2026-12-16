package db.migration;

import com.genzpay.appconfig.domain.ImageFacts;
import com.genzpay.appconfig.service.ImageInspector;
import java.io.IOException;
import java.io.InputStream;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.util.List;
import java.util.UUID;
import org.flywaydb.core.api.migration.BaseJavaMigration;
import org.flywaydb.core.api.migration.Context;

public class V17__seed_launch_creatives extends BaseJavaMigration {

    private record Creative(String file, String placement, String title, String body, String art, String tone,
            String ctaLabel, String ctaTarget, String audience, int priority) {
    }

    private static final List<Creative> CREATIVES = List.of(
            new Creative("hero-coins", "HERO", "Coins on every payment", "Pay ₹10 or more and win a reward card",
                    "COINS", "NAVY", "See rewards", "REWARDS", "EVERYONE", 90),
            new Creative("hero-scan", "HERO", "Pay any shop in one scan", "Point, tap, enter your PIN. Done",
                    "SCAN", "NAVY", "Scan & pay", "SCAN", "EVERYONE", 80),
            new Creative("hero-wallet", "HERO", "Top up your wallet in seconds", "UPI, cards or netbanking",
                    "WALLET", "GREEN", "Add money", "ADD_MONEY", "EVERYONE", 70),
            new Creative("strip-shop", "STRIP", "Pay your first shop", "Scan any GenzPay QR to pay",
                    "SCAN", "AMBER", "Scan & pay", "SCAN", "NO_PAYMENTS", 100),
            new Creative("strip-spends", "STRIP", "Know where it goes", "Your spends by week and month",
                    "CHART", "GREEN", "Open spends", "SPENDS", "HAS_PAYMENTS", 60),
            new Creative("strip-coins", "STRIP", "Coins become cash", "100 coins add ₹10 to your wallet",
                    "COINS", "AMBER", "See rewards", "REWARDS", "EVERYONE", 50),
            new Creative("strip-pin", "STRIP", "Your PIN is yours", "GenzPay never asks for your PIN. Ever",
                    "SHIELD", "NAVY", null, null, "EVERYONE", 20));

    @Override
    public void migrate(Context context) throws Exception {
        Connection connection = context.getConnection();
        for (Creative creative : CREATIVES) {
            byte[] bytes = read(creative.file());
            UUID imageId = insertImage(connection, "Launch " + creative.file(), bytes);
            insertBanner(connection, creative, imageId);
        }
    }

    private static byte[] read(String file) throws IOException {
        try (InputStream stream = V17__seed_launch_creatives.class.getResourceAsStream("/banner-art/" + file + ".jpg")) {
            if (stream == null) {
                throw new IllegalStateException("Missing banner art " + file);
            }
            return stream.readAllBytes();
        }
    }

    private static UUID insertImage(Connection connection, String name, byte[] bytes) throws SQLException {
        ImageFacts facts = ImageInspector.inspect(bytes);
        UUID id = UUID.randomUUID();
        try (PreparedStatement statement = connection.prepareStatement(
                "insert into banner_images (id, name, content_type, width, height, size_bytes, sha256, bytes) "
                        + "values (?, ?, ?, ?, ?, ?, ?, ?)")) {
            statement.setObject(1, id);
            statement.setString(2, name);
            statement.setString(3, facts.contentType());
            statement.setInt(4, facts.width());
            statement.setInt(5, facts.height());
            statement.setInt(6, bytes.length);
            statement.setString(7, facts.sha256());
            statement.setBytes(8, bytes);
            statement.executeUpdate();
        }
        return id;
    }

    private static void insertBanner(Connection connection, Creative creative, UUID imageId) throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement(
                "insert into banners (id, title, body, art, tone, cta_label, cta_target, audience, priority, "
                        + "placement, image_id) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")) {
            statement.setObject(1, UUID.randomUUID());
            statement.setString(2, creative.title());
            statement.setString(3, creative.body());
            statement.setString(4, creative.art());
            statement.setString(5, creative.tone());
            statement.setString(6, creative.ctaLabel());
            statement.setString(7, creative.ctaTarget());
            statement.setString(8, creative.audience());
            statement.setInt(9, creative.priority());
            statement.setString(10, creative.placement());
            statement.setObject(11, imageId);
            statement.executeUpdate();
        }
    }
}
