package com.genzpay.merchant.api;

import com.genzpay.merchant.service.MerchantDirectoryService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/merchants")
@PreAuthorize("hasRole('CUSTOMER')")
public class MerchantDirectoryController {

    private final MerchantDirectoryService directoryService;

    public MerchantDirectoryController(MerchantDirectoryService directoryService) {
        this.directoryService = directoryService;
    }

    @GetMapping("/{paymentAddress}")
    public MerchantDirectoryResponse find(@PathVariable String paymentAddress) {
        return directoryService.find(paymentAddress);
    }
}
