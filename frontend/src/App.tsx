import { useCallback, useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";

import {
  API_BASE_URL,
  getCurrentUser,
  logout,
  setUnauthorizedHandler,
} from "@/api/client";
import { CreateExercisePage } from "@/components/CreateExercisePage";
import { CreateWorkoutPlanPage } from "@/components/CreateWorkoutPlanPage";
import { ExercisesPage } from "@/components/ExercisesPage";
import { LandingPage } from "@/components/LandingPage";
import { AppHeader } from "@/components/layout/AppHeader";
import { BottomNav, type ActiveTab } from "@/components/layout/BottomNav";
import { WorkoutLoader } from "@/components/WorkoutLoader";
import { WorkoutPlansPage } from "@/components/WorkoutPlansPage";
import type { AuthenticatedUser, Exercise, WorkoutPlan } from "@/types/api";

function getInitialAuthError(): string | null {
  const params = new URLSearchParams(window.location.search);
  const errorParam = params.get("auth_error");
  return errorParam ? `Google sign-in failed: ${errorParam}` : null;
}

function App() {
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState<string | null>(getInitialAuthError);
  const [sessionExpired, setSessionExpired] = useState(false);

  const [activeTab, setActiveTab] = useState<ActiveTab>("plans");
  const [createdPlanId, setCreatedPlanId] = useState<number | null>(null);
  const [exerciseRefreshSignal, setExerciseRefreshSignal] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      setSessionExpired(true);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has("auth_error")) {
      params.delete("auth_error");
      const nextSearch = params.toString();
      const nextUrl =
        window.location.pathname + (nextSearch ? `?${nextSearch}` : "");
      window.history.replaceState({}, "", nextUrl);
    }

    let cancelled = false;
    getCurrentUser()
      .then((currentUser) => {
        if (cancelled) return;
        setUser(currentUser);
        if (currentUser) {
          setSessionExpired(false);
          setAuthError(null);
        }
      })
      .catch((error) => {
        if (cancelled) return;
        console.error("Failed to check authentication state:", error);
        setAuthError("Unable to reach authentication server.");
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingAuth(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleGoogleLogin = useCallback(() => {
    window.location.href = `${API_BASE_URL}/oauth2/authorization/google`;
  }, []);

  const handleLogout = useCallback(() => {
    void logout().finally(() => {
      setUser(null);
      setSessionExpired(false);
      setActiveTab("plans");
    });
  }, []);

  const handleOpenPlans = useCallback(() => setActiveTab("plans"), []);
  const handleOpenExercises = useCallback(() => setActiveTab("exercises"), []);
  const handleOpenCreatePlan = useCallback(
    () => setActiveTab("create-plan"),
    [],
  );
  const handleOpenCreateExercise = useCallback(
    () => setActiveTab("create-exercise"),
    [],
  );

  const handleExerciseCreated = useCallback((exercise: Exercise) => {
    setExerciseRefreshSignal((n) => n + 1);
    setActiveTab("exercises");
    setToast(`Added "${exercise.name}" to your library.`);
  }, []);

  const handlePlanCreated = useCallback((plan: WorkoutPlan) => {
    setCreatedPlanId(plan.id);
    setActiveTab("plans");
    setToast(`Created "${plan.name}" with 7 workout days.`);
  }, []);

  if (loadingAuth) {
    return (
      <div className="mx-auto flex min-h-svh w-full max-w-[480px] items-center justify-center border-x border-border/50 bg-background p-6">
        <WorkoutLoader label="Checking your workout session..." />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto flex min-h-svh w-full max-w-[480px] flex-col border-x border-border/50 bg-background">
        <LandingPage
          onGoogleLogin={handleGoogleLogin}
          authError={authError}
          sessionExpired={sessionExpired}
        />
      </div>
    );
  }

  return (
    <div className="relative mx-auto flex min-h-svh w-full max-w-[480px] flex-col border-x border-border/50 bg-background">
      <AppHeader user={user} onLogout={handleLogout} />

      {toast && (
        <div
          className="sticky top-16 z-30 mx-4 mt-2.5 flex items-center justify-center gap-2 rounded-xl bg-primary px-3.5 py-2.5 text-xs font-bold text-primary-foreground shadow-md"
          role="status"
        >
          <CheckCircle2 className="size-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <main className="flex-1 px-4 pt-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
        {activeTab === "plans" && (
          <WorkoutPlansPage
            initialPlanId={createdPlanId}
            onOpenCreatePlan={handleOpenCreatePlan}
            onOpenCreateExercise={handleOpenCreateExercise}
          />
        )}

        {activeTab === "exercises" && (
          <ExercisesPage
            refreshSignal={exerciseRefreshSignal}
            onOpenCreateExercise={handleOpenCreateExercise}
          />
        )}

        {activeTab === "create-plan" && (
          <CreateWorkoutPlanPage
            onCreated={handlePlanCreated}
            onCancel={handleOpenPlans}
          />
        )}

        {activeTab === "create-exercise" && (
          <CreateExercisePage
            onCreated={handleExerciseCreated}
            onCancel={handleOpenExercises}
          />
        )}
      </main>

      <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />
    </div>
  );
}

export default App;
