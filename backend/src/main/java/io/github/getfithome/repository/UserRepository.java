package io.github.getfithome.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import io.github.getfithome.entity.User;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);
}
