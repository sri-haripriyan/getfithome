import { useEffect, useState } from "react";
import {
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  Dumbbell,
  LogOut,
  PlusCircle,
} from "lucide-react";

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
import { Button } from "@/components/ui/button";
import { WorkoutLoader } from "@/components/WorkoutLoader";
import { WorkoutPlansPage } from "@/components/WorkoutPlansPage";
import { cn } from "@/lib/utils";
import type { AuthenticatedUser, Exercise, WorkoutPlan } from "@/types/api";

type ActiveTab = "plans" | "exercises" | "create-plan" | "create-exercise";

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
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null);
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

  const handleGoogleLogin = () => {
    window.location.href = `${API_BASE_URL}/oauth2/authorization/google`;
  };

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      setUser(null);
      setSessionExpired(false);
      setActiveTab("plans");
    }
  };

  const handleExerciseCreated = (exercise: Exercise) => {
    setExerciseRefreshSignal((n) => n + 1);
    setActiveTab("exercises");
    setToast(`Added "${exercise.name}" to your library.`);
  };

  const handlePlanCreated = (plan: WorkoutPlan) => {
    setSelectedPlanId(plan.id);
    setActiveTab("plans");
    setToast(`Created "${plan.name}" with 7 workout days.`);
  };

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

  const avatarInitial = (user.username || user.email || "U")
    .slice(0, 1)
    .toUpperCase();

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    icon: typeof CalendarDays;
  }> = [
    { id: "plans", label: "Plans", icon: CalendarDays },
    { id: "exercises", label: "Exercises", icon: Dumbbell },
    { id: "create-plan", label: "New Plan", icon: CalendarPlus },
    { id: "create-exercise", label: "Add Move", icon: PlusCircle },
  ];

  return (
    <div className="relative mx-auto flex min-h-svh w-full max-w-[480px] flex-col border-x border-border/50 bg-background">
      <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-border bg-background/90 px-4 py-3 backdrop-blur-md">
        <div className="inline-flex items-center gap-2">
          <span
            className="grid size-8 place-items-center rounded-xl bg-gradient-to-br from-primary to-emerald-400 text-primary-foreground"
            aria-hidden="true"
          >
            <Dumbbell className="size-4 stroke-[2.5]" />
          </span>
          <span className="text-base font-bold tracking-tight">GetFitHome</span>
        </div>

        <div className="flex items-center gap-1.5">
          <span
            className="inline-flex max-w-[140px] items-center gap-1.5 rounded-full border border-border bg-card py-1 pl-1 pr-2.5"
            title={user.email}
          >
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary/15 text-xs font-bold text-primary">
              {avatarInitial}
            </span>
            <span className="truncate text-xs font-medium">
              {user.username}
            </span>
          </span>
          <Button
            type="button"
            variant="secondary"
            size="xs"
            onClick={() => void handleLogout()}
            aria-label="Log out"
          >
            <LogOut className="size-3.5" />
          </Button>
        </div>
      </header>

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
            selectedPlanId={selectedPlanId}
            onSelectPlanId={setSelectedPlanId}
            onOpenCreatePlan={() => setActiveTab("create-plan")}
            onOpenCreateExercise={() => setActiveTab("create-exercise")}
          />
        )}

        {activeTab === "exercises" && (
          <ExercisesPage
            refreshSignal={exerciseRefreshSignal}
            onOpenCreateExercise={() => setActiveTab("create-exercise")}
          />
        )}

        {activeTab === "create-plan" && (
          <CreateWorkoutPlanPage
            onCreated={handlePlanCreated}
            onCancel={() => setActiveTab("plans")}
          />
        )}

        {activeTab === "create-exercise" && (
          <CreateExercisePage
            onCreated={handleExerciseCreated}
            onCancel={() => setActiveTab("exercises")}
          />
        )}
      </main>

      <nav
        className="fixed bottom-0 left-1/2 z-25 grid w-full max-w-[480px] -translate-x-1/2 grid-cols-4 gap-1 border-t border-border bg-background/95 px-2 pt-1.5 pb-[calc(0.45rem+env(safe-area-inset-bottom))] backdrop-blur-md"
        aria-label="Primary navigation"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={cn(
                "flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold transition-colors",
                active
                  ? "bg-primary/15 text-primary"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default App;
