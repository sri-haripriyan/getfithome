export interface ApiResponse<T> {
  success: boolean;
  status: number;
  message: string;
  data: T;
  errors?: Record<string, string>;
  timestamp: string;
}

export interface AuthenticatedUser {
  id: number;
  email: string;
  username: string;
  profileImageUrl: string | null;
}

export type Gender = "MALE" | "FEMALE" | "OTHER" | "PREFER_NOT_TO_SAY";

export type ExperienceLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";

export interface UserProfile {
  userId: number;
  username: string;
  email: string;
  profileImageUrl: string | null;
  dateOfBirth: string | null;
  gender: Gender | null;
  experienceLevel: ExperienceLevel | null;
  fitnessGoal: string | null;
}

export interface UpdateUserProfilePayload {
  username: string;
  dateOfBirth: string | null;
  gender: Gender | null;
  experienceLevel: ExperienceLevel | null;
  fitnessGoal: string | null;
}

export interface UserMeasurement {
  id: number;
  height: number | null;
  weight: number | null;
  createdAt: string;
}

export interface CreateUserMeasurementPayload {
  height: number | null;
  weight: number | null;
}

export interface Exercise {
  id: number;
  name: string;
  muscleGroups: string[];
  equipment: string | null;
  instructions: string | null;
}

export interface ExercisePayload {
  name: string;
  muscleGroups: string[];
  equipment: string | null;
  instructions: string | null;
}

export type DayType = "TRAINING" | "REST";

export interface WorkoutDayInput {
  dayOfWeek: number;
  dayType: DayType;
  notes: string | null;
  exercises: WorkoutExercise[];
}

export interface CreateWorkoutPlanPayload {
  name: string;
  description: string | null;
  startDate: string | null;
  status: string;
  workoutDays: Array<{
    dayOfWeek: number;
    dayType: DayType;
    notes: string | null;
  }>;
}

export interface WorkoutExercise {
  id: number;
  workoutDayId: number;
  exerciseId: number;
  exerciseName: string;
  muscleGroups: string[];
  equipment: string | null;
  instructions: string | null;
  position: string;
  targetSets: number;
  targetReps: number;
  restSeconds: number | null;
}

export interface WorkoutDay {
  id: number;
  dayOfWeek: number;
  dayType: DayType;
  notes: string | null;
  exercises: WorkoutExercise[];
}

export interface WorkoutPlan {
  id: number;
  name: string;
  description: string | null;
  startDate: string | null;
  status: string;
  workoutDays: WorkoutDay[];
}

export const WEEKDAY_NAMES: Record<number, string> = {
  1: "Monday",
  2: "Tuesday",
  3: "Wednesday",
  4: "Thursday",
  5: "Friday",
  6: "Saturday",
  7: "Sunday",
};

export interface WorkoutExercisePayload {
  exerciseId: number;
  position: string;
  targetSets: number;
  targetReps: number;
  restSeconds: number | null;
}

export interface ExerciseSetLogPayload {
  setNumber: number;
  actualReps: number;
  actualWeight?: number | null;
  restSeconds?: number | null;
}

export interface SessionExercisePayload {
  workoutExerciseId: number | null;
  exerciseId: number;
  position: number;
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED" | "SKIPPED";
  sets: ExerciseSetLogPayload[];
}

export interface CreateWorkoutSessionPayload {
  clientSessionId: string;
  workoutDayId: number;
  scheduledDate: string;
  startedAt: string;
  completedAt: string;
  durationSeconds: number;
  status: "IN_PROGRESS" | "COMPLETED" | "ABANDONED";
  exercises: SessionExercisePayload[];
}

export interface ExerciseSetLogResponse {
  setNumber: number;
  actualReps: number;
  actualWeight: number | null;
  restSeconds: number | null;
}

export interface SessionExerciseResponse {
  id: number;
  workoutExerciseId: number | null;
  exerciseId: number;
  exerciseName: string;
  position: number;
  status: string;
  targetSets: number | null;
  targetReps: number | null;
  sets: ExerciseSetLogResponse[];
}

export interface WorkoutSessionResponse {
  id: number;
  clientSessionId: string | null;
  planId: number;
  planName: string;
  workoutDayId: number;
  dayName: string;
  scheduledDate: string;
  startedAt: string | null;
  completedAt: string | null;
  durationSeconds: number;
  status: string;
  exercises: SessionExerciseResponse[];
}
