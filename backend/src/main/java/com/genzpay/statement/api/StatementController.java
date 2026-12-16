package com.genzpay.statement.api;

import com.genzpay.common.security.AuthenticatedUser;
import com.genzpay.common.time.DayRange;
import com.genzpay.statement.domain.StatementFormat;
import com.genzpay.statement.service.Statement;
import com.genzpay.statement.service.StatementCsvWriter;
import com.genzpay.statement.service.StatementPdfRenderer;
import com.genzpay.statement.service.StatementService;
import com.genzpay.statement.service.StatementText;
import java.time.LocalDate;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@PreAuthorize("hasRole('CUSTOMER')")
public class StatementController {

    private final StatementService statements;
    private final StatementCsvWriter csv;
    private final StatementPdfRenderer pdf;

    public StatementController(StatementService statements, StatementCsvWriter csv, StatementPdfRenderer pdf) {
        this.statements = statements;
        this.csv = csv;
        this.pdf = pdf;
    }

    @GetMapping("/api/v1/wallet/statement")
    public ResponseEntity<byte[]> statement(@AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam LocalDate from, @RequestParam LocalDate to,
            @RequestParam(defaultValue = "PDF") StatementFormat format) {
        DayRange range = DayRange.of(from, to);
        Statement statement = statements.statement(user.userId(), range);
        byte[] body = format == StatementFormat.PDF ? pdf.render(statement) : csv.write(statement);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(format.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename(StatementText.fileName(range, format)).build().toString())
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(body);
    }
}
