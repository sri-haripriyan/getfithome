package io.github.getfithome.dto.profile;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import io.github.getfithome.entity.UserMeasurement;

public record UserMeasurementResponse(
        Long id,
        BigDecimal height,
        BigDecimal weight,
        LocalDateTime createdAt) {

    public static UserMeasurementResponse from(UserMeasurement measurement) {
        return new UserMeasurementResponse(
                measurement.getId(),
                measurement.getHeight(),
                measurement.getWeight(),
                measurement.getCreatedAt());
    }
}
