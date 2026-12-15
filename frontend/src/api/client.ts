import type {
  ApiResponse,
  AuthenticatedUser,
  CreateUserMeasurementPayload,
  CreateWorkoutPlanPayload,
  CreateWorkoutSessionPayload,
  Exercise,
  ExercisePayload,
  UpdateUserProfilePayload,
  UserMeasurement,
  UserProfile,
  WorkoutExercise,
  WorkoutExercisePayload,
  WorkoutPlan,
  WorkoutSessionResponse,
} from "../types/api";

export const API_BASE_URL =
  import.meta.env.VITE_API_URL ?? "http://localhost:8080";

export class ApiClientError extends Error {
  status: number;
  fieldErrors: Record<string, string>;

  constructor(
    status: number,
    message: string,
    fieldErrors: Record<string, string> = {},
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  unauthorizedHandler = handler;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    credentials: "include",
  });

  if (response.status === 401) {
    unauthorizedHandler?.();
    throw new ApiClientError(401, "Your session has expired. Please sign in again.");
  }

  let payload: ApiResponse<T> | null = null;
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    payload = (await response.json()) as ApiResponse<T>;
  }

  if (!response.ok || (payload && !payload.success)) {
    throw new ApiClientError(
      payload?.status ?? response.status,
      payload?.message ?? `Request failed with status ${response.status}`,
      payload?.errors ?? {},
    );
  }

  if (!payload) {
    return undefined as T;
  }

  return payload.data;
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
    method: "GET",
    credentials: "include",
  });

  if (response.status === 401) {
    return null;
  }

  if (!response.ok) {
    throw new ApiClientError(response.status, "Unable to verify session.");
  }

  const payload = (await response.json()) as ApiResponse<AuthenticatedUser>;
  return payload.data;
}

export async function logout(): Promise<void> {
  await request<null>("/api/auth/logout", { method: "POST" });
}

export interface ExerciseQuery {
  search?: string;
  muscleGroup?: string;
  equipment?: string;
}

export async function getExercises(
  query: ExerciseQuery = {},
): Promise<Exercise[]> {
  const params = new URLSearchParams();
  if (query.search?.trim()) {
    params.set("search", query.search.trim());
  }
  if (query.muscleGroup?.trim()) {
    params.set("muscleGroup", query.muscleGroup.trim());
  }
  if (query.equipment?.trim()) {
    params.set("equipment", query.equipment.trim());
  }
  const qs = params.toString();
  return request<Exercise[]>(`/api/exercises${qs ? `?${qs}` : ""}`);
}

export async function createExercise(
  payload: ExercisePayload,
): Promise<Exercise> {
  return request<Exercise>("/api/exercises", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateExercise(
  id: number,
  payload: ExercisePayload,
): Promise<Exercise> {
  return request<Exercise>(`/api/exercises/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function deleteExercise(id: number): Promise<void> {
  await request<null>(`/api/exercises/${id}`, {
    method: "DELETE",
  });
}

export async function getWorkoutPlans(): Promise<WorkoutPlan[]> {
  return request<WorkoutPlan[]>("/api/workout-plans");
}

export async function getActiveWorkoutPlan(): Promise<WorkoutPlan | null> {
  return request<WorkoutPlan | null>("/api/workout-plans/active");
}

export async function activateWorkoutPlan(planId: number): Promise<WorkoutPlan> {
  return request<WorkoutPlan>(`/api/workout-plans/${planId}/activate`, {
    method: "PATCH",
  });
}

export async function deactivateWorkoutPlan(
  planId: number,
): Promise<WorkoutPlan> {
  return request<WorkoutPlan>(`/api/workout-plans/${planId}/deactivate`, {
    method: "PATCH",
  });
}

export async function getWorkoutPlanById(planId: number): Promise<WorkoutPlan> {
  return request<WorkoutPlan>(`/api/workout-plans/${planId}`);
}

export async function createWorkoutPlan(
  payload: CreateWorkoutPlanPayload,
): Promise<WorkoutPlan> {
  return request<WorkoutPlan>("/api/workout-plans", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function addWorkoutExercise(
  workoutDayId: number,
  payload: WorkoutExercisePayload,
): Promise<WorkoutExercise> {
  return request<WorkoutExercise>(
    `/api/workout-days/${workoutDayId}/exercises`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export async function deleteWorkoutExercise(
  workoutDayId: number,
  workoutExerciseId: number,
): Promise<void> {
  await request<null>(
    `/api/workout-days/${workoutDayId}/exercises/${workoutExerciseId}`,
    {
      method: "DELETE",
    },
  );
}

export async function getProfile(): Promise<UserProfile> {
  return request<UserProfile>("/api/profile");
}

export async function updateProfile(
  payload: UpdateUserProfilePayload,
): Promise<UserProfile> {
  return request<UserProfile>("/api/profile", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function getLatestMeasurement(): Promise<UserMeasurement | null> {
  return request<UserMeasurement | null>("/api/measurements/latest");
}

export async function logMeasurement(
  payload: CreateUserMeasurementPayload,
): Promise<UserMeasurement> {
  return request<UserMeasurement>("/api/measurements", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function syncWorkoutSessions(
  sessions: CreateWorkoutSessionPayload[],
): Promise<WorkoutSessionResponse[]> {
  return request<WorkoutSessionResponse[]>("/api/workout-sessions/sync", {
    method: "POST",
    body: JSON.stringify({ sessions }),
  });
}

export async function getWorkoutSessions(
  date?: string,
): Promise<WorkoutSessionResponse[]> {
  const query = date ? `?date=${encodeURIComponent(date)}` : "";
  return request<WorkoutSessionResponse[]>(`/api/workout-sessions${query}`);
}
