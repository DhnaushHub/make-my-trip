package com.makemytrip.makemytrip.controllers.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record PasswordChangeRequest(
        @NotBlank @Size(max = 72) String oldPassword,
        @NotBlank @Size(min = 10, max = 72) String newPassword
) {
}
