package com.genzpay.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.genzpay.auth.api.AuthResponse;
import com.genzpay.common.security.Role;
import com.genzpay.support.IntegrationTest;
import com.genzpay.support.TestApi;
import com.genzpay.support.TestUsers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

@IntegrationTest
class PlatformAdminIT {

    @Autowired
    private TestUsers users;

    @Autowired
    private TestApi api;

    @Test
    void configuredAdminIsCreatedOnStartupAndCanSignIn() throws Exception {
        AuthResponse admin = users.platformAdmin();

        assertThat(admin.user().role()).isEqualTo(Role.PLATFORM_ADMIN);
        assertThat(admin.user().merchantId()).isNull();
        api.get("/api/v1/auth/me", admin.accessToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Test Platform Admin"));
    }

    @Test
    void adminCannotUseMerchantOrWalletEndpoints() throws Exception {
        String token = users.platformAdmin().accessToken();

        api.get("/api/v1/merchant/payments", token).andExpect(status().isForbidden());
        api.get("/api/v1/wallet", token).andExpect(status().isForbidden());
    }
}
