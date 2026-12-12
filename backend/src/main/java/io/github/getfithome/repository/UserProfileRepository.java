package io.github.getfithome.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import io.github.getfithome.entity.UserProfile;

public interface UserProfileRepository extends JpaRepository<UserProfile, Long> {

    Optional<UserProfile> findByUserId(Long userId);
}
