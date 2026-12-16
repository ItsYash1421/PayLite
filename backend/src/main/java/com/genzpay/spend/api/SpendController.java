package com.genzpay.spend.api;

import com.genzpay.common.security.AuthenticatedUser;
import com.genzpay.common.time.DayRange;
import com.genzpay.spend.domain.SpendPeriod;
import com.genzpay.spend.service.SpendService;
import java.time.LocalDate;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@PreAuthorize("hasRole('CUSTOMER')")
public class SpendController {

    private final SpendService spends;

    public SpendController(SpendService spends) {
        this.spends = spends;
    }

    @GetMapping("/api/v1/spends")
    public SpendsResponse spends(@AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(defaultValue = "WEEK") SpendPeriod period,
            @RequestParam(required = false) LocalDate from, @RequestParam(required = false) LocalDate to) {
        if (from == null && to == null) {
            return spends.spends(user.userId(), period);
        }
        return spends.spends(user.userId(), DayRange.of(from, to));
    }

    @GetMapping("/api/v1/payees")
    public List<PayeeResponse> payees(@AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(defaultValue = "8") int limit) {
        return spends.payees(user.userId(), limit);
    }
}
