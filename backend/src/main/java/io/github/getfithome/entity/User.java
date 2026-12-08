package io.github.getfithome.entity;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import io.github.getfithome.enums.LoginProvider;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String email;

    @Enumerated(EnumType.STRING)
    @Column(name = "login_provider", nullable = false, length = 30)
    private LoginProvider loginProvider;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @OneToOne(mappedBy = "user", cascade = CascadeType.ALL, orphanRemoval = true)
    private UserProfile profile;

    @OneToMany(mappedBy = "user")
    @OrderBy("createdAt DESC")
    private java.util.List<UserMeasurement> measurements = new java.util.ArrayList<>();

    @OneToMany(mappedBy = "user")
    private List<WorkoutPlan> workoutPlans = new ArrayList<>();

    @OneToMany(mappedBy = "user")
    private List<WorkoutSession> workoutSessions = new ArrayList<>();

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}
