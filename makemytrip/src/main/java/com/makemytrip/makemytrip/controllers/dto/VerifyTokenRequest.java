package com.makemytrip.makemytrip.controllers.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record VerifyTokenRequest(
        @NotBlank @Size(max = 128) String token
) {
}
