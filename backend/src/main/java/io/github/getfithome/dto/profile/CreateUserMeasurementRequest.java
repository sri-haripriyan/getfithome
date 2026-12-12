package io.github.getfithome.dto.profile;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;

public record CreateUserMeasurementRequest(
        @DecimalMin(value = "30.00", message = "Height must be at least 30 cm")
        @DecimalMax(value = "300.00", message = "Height must not exceed 300 cm")
        @Digits(integer = 3, fraction = 2, message = "Height can have up to 3 integer digits and 2 decimals")
        BigDecimal height,

        @DecimalMin(value = "10.00", message = "Weight must be at least 10 kg")
        @DecimalMax(value = "500.00", message = "Weight must not exceed 500 kg")
        @Digits(integer = 3, fraction = 2, message = "Weight can have up to 3 integer digits and 2 decimals")
        BigDecimal weight) {
}
