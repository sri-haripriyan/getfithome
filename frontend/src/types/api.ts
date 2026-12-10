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
}

export interface Exercise {
  id: number;
  name: string;
  muscleGroup: string | null;
  equipment: string | null;
  instructions: string | null;
}

export interface ExercisePayload {
  name: string;
  muscleGroup: string | null;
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
  muscleGroup: string | null;
  equipment: string | null;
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
