package io.github.getfithome.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import io.github.getfithome.entity.MuscleGroup;

public interface MuscleGroupRepository extends JpaRepository<MuscleGroup, Long> {

    Optional<MuscleGroup> findByNameIgnoreCase(String name);
}
