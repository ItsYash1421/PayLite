package com.genzpay.merchant.api;

import java.util.List;

public record TeamResponse(List<TeamMemberResponse> members, List<TeamInviteResponse> invites) {
}
