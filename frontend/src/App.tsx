import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, CloudOff, RefreshCw } from "lucide-react";

import {
  API_BASE_URL,
  getCurrentUser,
  logout,
  setUnauthorizedHandler,
} from "@/api/client";
import {
  getCachedUser,
  getPendingSessionQueue,
  setCachedUser,
  SYNC_UPDATED_EVENT,
  syncPendingWorkoutSessions,
} from "@/lib/offlineSync";
import { CreateExercisePage } from "@/components/CreateExercisePage";
import { CreateWorkoutPlanPage } from "@/components/CreateWorkoutPlanPage";
import { ExercisesPage } from "@/components/ExercisesPage";
import { LandingPage } from "@/components/LandingPage";
import { AppHeader } from "@/components/layout/AppHeader";
import { BottomNav, type ActiveTab } from "@/components/layout/BottomNav";
import { MyPlansPage } from "@/components/MyPlansPage";
import { PersonalInformationPage } from "@/components/PersonalInformationPage";
import { ProfilePage } from "@/components/ProfilePage";
import { WorkoutHistoryPage } from "@/components/WorkoutHistoryPage";
import { WorkoutLoader } from "@/components/WorkoutLoader";
import { WorkoutPlansPage } from "@/components/WorkoutPlansPage";
import { CloudXIcon } from "@/components/workout-today/CompletedWorkoutsSection";
import type {
  AuthenticatedUser,
  Exercise,
  UserProfile,
  WorkoutPlan,
} from "@/types/api";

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

  const [activeTab, setActiveTab] = useState<ActiveTab>("workout");
  const [planToEdit, setPlanToEdit] = useState<WorkoutPlan | null>(null);
  const [myPlansReturnTab, setMyPlansReturnTab] =
    useState<ActiveTab>("workout");
  const [workoutRefreshSignal, setWorkoutRefreshSignal] = useState(0);
  const [exerciseRefreshSignal, setExerciseRefreshSignal] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );
  const [pendingSyncCount, setPendingSyncCount] = useState(
    () => getPendingSessionQueue().length,
  );
  const [syncing, setSyncing] = useState(false);

  const runSessionSync = useCallback(async (showSuccessToast = false) => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      return;
    }
    if (getPendingSessionQueue().length === 0) {
      setPendingSyncCount(0);
      return;
    }
    setSyncing(true);
    try {
      const result = await syncPendingWorkoutSessions();
      setPendingSyncCount(getPendingSessionQueue().length);
      if (showSuccessToast && result.syncedIds.length > 0) {
        setToast(
          `Synced ${result.syncedIds.length} offline ${result.syncedIds.length === 1 ? "workout" : "workouts"} to database.`,
        );
      }
    } finally {
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setCachedUser(null);
      setUser(null);
      setSessionExpired(true);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    const refreshPending = () => {
      setPendingSyncCount(getPendingSessionQueue().length);
    };
    const handleOnline = () => {
      setIsOnline(true);
      if (user) {
        void runSessionSync(true);
      }
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener(SYNC_UPDATED_EVENT, refreshPending);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener(SYNC_UPDATED_EVENT, refreshPending);
    };
  }, [user, runSessionSync]);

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
        setCachedUser(currentUser);
        if (currentUser) {
          setSessionExpired(false);
          setAuthError(null);
          void runSessionSync(false);
        }
      })
      .catch((error) => {
        if (cancelled) return;
        const cachedUser = getCachedUser();
        if (cachedUser) {
          setUser(cachedUser);
          setAuthError(null);
          return;
        }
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
  }, [runSessionSync]);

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
      setCachedUser(null);
      setUser(null);
      setSessionExpired(false);
      setPlanToEdit(null);
      setActiveTab("workout");
    });
  }, []);

  const handleSelectBottomTab = useCallback((tab: ActiveTab) => {
    if (tab === "create-plan") {
      setPlanToEdit(null);
    }
    if (tab === "my-plans") {
      setMyPlansReturnTab("workout");
    }
    setActiveTab(tab);
  }, []);

  const handleOpenWorkout = useCallback(() => setActiveTab("workout"), []);
  const handleOpenExercises = useCallback(() => setActiveTab("exercises"), []);
  const handleOpenCreatePlan = useCallback(() => {
    setPlanToEdit(null);
    setActiveTab("create-plan");
  }, []);
  const handleOpenEditPlan = useCallback((plan: WorkoutPlan) => {
    setPlanToEdit(plan);
    setActiveTab("create-plan");
  }, []);
  const handleOpenCreateExercise = useCallback(
    () => setActiveTab("create-exercise"),
    [],
  );
  const handleOpenMyPlansFromWorkout = useCallback(() => {
    setMyPlansReturnTab("workout");
    setActiveTab("my-plans");
  }, []);
  const handleOpenMyPlansFromProfile = useCallback(() => {
    setMyPlansReturnTab("profile");
    setActiveTab("my-plans");
  }, []);
  const handleCloseMyPlans = useCallback(
    () => setActiveTab(myPlansReturnTab),
    [myPlansReturnTab],
  );
  const handleOpenProfile = useCallback(() => setActiveTab("profile"), []);
  const handleOpenPersonalInfo = useCallback(
    () => setActiveTab("personal-info"),
    [],
  );

  const handleExerciseCreated = useCallback((exercise: Exercise) => {
    setExerciseRefreshSignal((n) => n + 1);
    setActiveTab("exercises");
    setToast(`Added "${exercise.name}" to your library.`);
  }, []);

  const handlePlanSaved = useCallback((plan: WorkoutPlan) => {
    setWorkoutRefreshSignal((n) => n + 1);
    setToast(`Created "${plan.name}". Add exercises to your training days.`);
  }, []);

  const handleFinishEditingPlan = useCallback(() => {
    setPlanToEdit(null);
    setWorkoutRefreshSignal((n) => n + 1);
    setActiveTab("workout");
  }, []);

  const handlePlanActivated = useCallback((plan: WorkoutPlan) => {
    setWorkoutRefreshSignal((n) => n + 1);
    setActiveTab("workout");
    setToast(`"${plan.name}" is now your active workout plan.`);
  }, []);

  const handlePlanDeactivated = useCallback((plan: WorkoutPlan) => {
    setWorkoutRefreshSignal((n) => n + 1);
    setToast(`"${plan.name}" is now inactive.`);
  }, []);

  const handleProfileUpdated = useCallback((profile: UserProfile) => {
    setUser((prev) =>
      prev
        ? {
            ...prev,
            username: profile.username,
            profileImageUrl: profile.profileImageUrl,
          }
        : prev,
    );
    setActiveTab("profile");
    setToast("Personal information updated.");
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
      <AppHeader user={user} isOnline={isOnline} onLogout={handleLogout} />

      {(!isOnline || pendingSyncCount > 0) && (
        <div className="mx-4 mt-2.5 flex items-center justify-between gap-2 rounded-xl bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          <span className="inline-flex items-center gap-1.5">
            {pendingSyncCount > 0 ? (
              <CloudXIcon className="size-3.5 shrink-0 text-amber-300" />
            ) : (
              <CloudOff className="size-3.5 shrink-0 text-amber-300" />
            )}
            {!isOnline
              ? pendingSyncCount > 0
                ? `Offline • ${pendingSyncCount} ${pendingSyncCount === 1 ? "workout" : "workouts"} queued to sync`
                : "Offline mode • workouts saved locally"
              : `${pendingSyncCount} offline ${pendingSyncCount === 1 ? "workout" : "workouts"} waiting to sync`}
          </span>
          {isOnline && pendingSyncCount > 0 && (
            <button
              type="button"
              disabled={syncing}
              onClick={() => void runSessionSync(true)}
              className="inline-flex shrink-0 items-center gap-1 font-semibold text-primary hover:underline disabled:opacity-50"
            >
              <RefreshCw className={`size-3 ${syncing ? "animate-spin" : ""}`} />
              {syncing ? "Syncing..." : "Sync now"}
            </button>
          )}
        </div>
      )}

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
        {activeTab === "workout" && (
          <WorkoutPlansPage
            refreshSignal={workoutRefreshSignal}
            onOpenCreatePlan={handleOpenCreatePlan}
            onOpenMyPlans={handleOpenMyPlansFromWorkout}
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
            key={planToEdit?.id ?? "new-plan"}
            initialPlan={planToEdit}
            onPlanSaved={handlePlanSaved}
            onFinishEditing={handleFinishEditingPlan}
            onOpenCreateExercise={handleOpenCreateExercise}
            onCancel={handleOpenWorkout}
          />
        )}

        {activeTab === "create-exercise" && (
          <CreateExercisePage
            onCreated={handleExerciseCreated}
            onCancel={handleOpenExercises}
          />
        )}

        {activeTab === "my-plans" && (
          <MyPlansPage
            onBack={handleCloseMyPlans}
            onOpenCreatePlan={handleOpenCreatePlan}
            onEditPlan={handleOpenEditPlan}
            onPlanActivated={handlePlanActivated}
            onPlanDeactivated={handlePlanDeactivated}
          />
        )}

        {activeTab === "profile" && (
          <ProfilePage
            user={user}
            onOpenPersonalInfo={handleOpenPersonalInfo}
            onOpenMyPlans={handleOpenMyPlansFromProfile}
            onOpenWorkoutHistory={() => setActiveTab("workout-history")}
            onLogout={handleLogout}
          />
        )}

        {activeTab === "workout-history" && (
          <WorkoutHistoryPage onBack={handleOpenProfile} />
        )}

        {activeTab === "personal-info" && (
          <PersonalInformationPage
            onBack={handleOpenProfile}
            onProfileUpdated={handleProfileUpdated}
          />
        )}
      </main>

      <BottomNav activeTab={activeTab} onSelectTab={handleSelectBottomTab} />
    </div>
  );
}

export default App;
