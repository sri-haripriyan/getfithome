package io.github.getfithome.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "exercise_set_logs", uniqueConstraints = {
        @UniqueConstraint(columnNames = { "session_exercise_id", "set_number" })
})
@Getter
@Setter
@NoArgsConstructor
public class ExerciseSetLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "session_exercise_id", nullable = false)
    private SessionExercise sessionExercise;

    @Column(name = "set_number", nullable = false)
    private Integer setNumber;

    @Column(name = "actual_reps")
    private Integer actualReps;

    @Column(name = "actual_weight", precision = 7, scale = 2)
    private BigDecimal actualWeight;

    @Column(name = "rest_seconds")
    private Integer restSeconds;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;
}
