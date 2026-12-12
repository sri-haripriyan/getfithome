package io.github.getfithome.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import io.github.getfithome.entity.UserMeasurement;

public interface UserMeasurementRepository extends JpaRepository<UserMeasurement, Long> {

    Optional<UserMeasurement> findTopByUserIdOrderByCreatedAtDescIdDesc(Long userId);

    List<UserMeasurement> findAllByUserIdOrderByCreatedAtDescIdDesc(Long userId);
}
