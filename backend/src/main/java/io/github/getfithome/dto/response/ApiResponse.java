package io.github.getfithome.dto.response;

import java.time.Instant;
import java.util.Map;

import org.springframework.http.HttpStatus;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ApiResponse<T>(
        boolean success,
        int status,
        String message,
        T data,
        Map<String, String> errors,
        Instant timestamp) {

    public static <T> ApiResponse<T> success(T data) {
        return success(HttpStatus.OK, "Success", data);
    }

    public static <T> ApiResponse<T> success(String message, T data) {
        return success(HttpStatus.OK, message, data);
    }

    public static <T> ApiResponse<T> success(HttpStatus status, String message, T data) {
        return new ApiResponse<>(true, status.value(), message, data, null, Instant.now());
    }

    public static ApiResponse<Void> success(String message) {
        return new ApiResponse<>(true, HttpStatus.OK.value(), message, null, null, Instant.now());
    }

    public static ApiResponse<Void> error(HttpStatus status, String message) {
        return new ApiResponse<>(false, status.value(), message, null, null, Instant.now());
    }

    public static ApiResponse<Void> error(
            HttpStatus status,
            String message,
            Map<String, String> errors) {
        return new ApiResponse<>(
                false,
                status.value(),
                message,
                null,
                (errors == null || errors.isEmpty()) ? null : errors,
                Instant.now());
    }
}
