import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ChevronRight,
  Download,
  Dumbbell,
  History,
  LogOut,
  Plus,
  Ruler,
  Scale,
  UserRound,
} from "lucide-react";

import {
  ApiClientError,
  getLatestMeasurement,
  logMeasurement,
} from "@/api/client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { WorkoutLoader } from "@/components/WorkoutLoader";
import { usePwaInstall } from "@/lib/pwa";
import type { AuthenticatedUser, UserMeasurement } from "@/types/api";

interface ProfilePageProps {
  user: AuthenticatedUser;
  onOpenPersonalInfo: () => void;
  onOpenMyPlans: () => void;
  onOpenWorkoutHistory: () => void;
  onLogout: () => void;
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function isMeasurementStale(isoString: string): boolean {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return false;
  }
  return Date.now() - parsed.getTime() >= SEVEN_DAYS_MS;
}

function formatMeasurementDate(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return isoString;
  }
  return parsed.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function ProfilePage({
  user,
  onOpenPersonalInfo,
  onOpenMyPlans,
  onOpenWorkoutHistory,
  onLogout,
}: ProfilePageProps) {
  const [imageError, setImageError] = useState(false);
  const [measurement, setMeasurement] = useState<UserMeasurement | null>(null);
  const [loadingMeasurement, setLoadingMeasurement] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [heightInput, setHeightInput] = useState("");
  const [weightInput, setWeightInput] = useState("");
  const [savingMeasurement, setSavingMeasurement] = useState(false);
  const [sheetError, setSheetError] = useState<string | null>(null);
  const [sheetFieldErrors, setSheetFieldErrors] = useState<
    Record<string, string>
  >({});
  const [showIosInstallTip, setShowIosInstallTip] = useState(false);
  const { canInstall, isInstalled, isIos, promptInstall } = usePwaInstall();

  useEffect(() => {
    let cancelled = false;

    getLatestMeasurement()
      .then((latest) => {
        if (!cancelled) {
          setMeasurement(latest);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : "Failed to load latest body measurements.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingMeasurement(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const openLogMeasurementSheet = () => {
    setHeightInput(
      measurement?.height !== null && measurement?.height !== undefined
        ? String(measurement.height)
        : "",
    );
    setWeightInput(
      measurement?.weight !== null && measurement?.weight !== undefined
        ? String(measurement.weight)
        : "",
    );
    setSheetError(null);
    setSheetFieldErrors({});
    setSheetOpen(true);
  };

  const handleLogMeasurement = async (event: FormEvent) => {
    event.preventDefault();
    setSheetError(null);
    setSheetFieldErrors({});

    const parsedHeight =
      heightInput.trim() === "" ? null : Number(heightInput.trim());
    const parsedWeight =
      weightInput.trim() === "" ? null : Number(weightInput.trim());

    if (parsedHeight === null && parsedWeight === null) {
      setSheetError("Enter height, weight, or both.");
      return;
    }

    setSavingMeasurement(true);
    try {
      const created = await logMeasurement({
        height: parsedHeight,
        weight: parsedWeight,
      });
      setMeasurement(created);
      setSheetOpen(false);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setSheetError(err.message);
        setSheetFieldErrors(err.fieldErrors);
      } else {
        setSheetError("Could not save body measurements.");
      }
    } finally {
      setSavingMeasurement(false);
    }
  };

  const avatarInitial = (user.username || user.email || "U")
    .slice(0, 1)
    .toUpperCase();

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center gap-4 py-1">
        {user.profileImageUrl && !imageError ? (
          <img
            src={user.profileImageUrl}
            alt={user.username}
            onError={() => setImageError(true)}
            referrerPolicy="no-referrer"
            className="size-16 shrink-0 rounded-full object-cover"
          />
        ) : (
          <div className="grid size-16 shrink-0 place-items-center rounded-full bg-primary/15 text-xl font-bold text-primary">
            {avatarInitial}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-bold tracking-tight">
            {user.username}
          </h2>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
        </div>
      </div>

      <div className="divide-y divide-border/50 border-y border-border/50">
        <button
          type="button"
          onClick={onOpenPersonalInfo}
          className="flex min-h-14 w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-white/[0.02] active:scale-[0.99]"
        >
          <span className="flex items-center gap-3">
            <UserRound className="size-4.5 shrink-0 text-primary" />
            <span>
              <span className="block text-sm font-semibold">
                Personal Information
              </span>
              <span className="block text-xs text-muted-foreground">
                Name, date of birth, gender, level &amp; goal
              </span>
            </span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
        </button>

        <button
          type="button"
          onClick={onOpenMyPlans}
          className="flex min-h-14 w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-white/[0.02] active:scale-[0.99]"
        >
          <span className="flex items-center gap-3">
            <History className="size-4.5 shrink-0 text-primary" />
            <span>
              <span className="block text-sm font-semibold">My Plans</span>
              <span className="block text-xs text-muted-foreground">
                Plan creation history &amp; switch active plan
              </span>
            </span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
        </button>

        <button
          type="button"
          onClick={onOpenWorkoutHistory}
          className="flex min-h-14 w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-white/[0.02] active:scale-[0.99]"
        >
          <span className="flex items-center gap-3">
            <Dumbbell className="size-4.5 shrink-0 text-primary" />
            <span>
              <span className="block text-sm font-semibold">
                Workout history
              </span>
              <span className="block text-xs text-muted-foreground">
                Completed sessions &amp; logged sets by day
              </span>
            </span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
        </button>

        {!isInstalled && (canInstall || isIos) && (
          <div className="py-3">
            <button
              type="button"
              onClick={() => {
                if (canInstall) {
                  void promptInstall();
                } else {
                  setShowIosInstallTip((prev) => !prev);
                }
              }}
              className="flex min-h-10 w-full items-center justify-between gap-3 text-left transition-colors hover:bg-white/[0.02] active:scale-[0.99]"
            >
              <span className="flex items-center gap-3">
                <Download className="size-4.5 shrink-0 text-primary" />
                <span>
                  <span className="block text-sm font-semibold">
                    Install GetFitHome App
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    Add to home screen for offline workout tracking
                  </span>
                </span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
            </button>
            {showIosInstallTip && !canInstall && (
              <p className="mt-2 pl-7 text-xs text-muted-foreground">
                In Safari, tap the <strong>Share</strong> icon and choose{" "}
                <strong>Add to Home Screen</strong>.
              </p>
            )}
          </div>
        )}
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold">Latest Body Measurements</h3>
            {measurement && (
              <p className="text-xs text-muted-foreground">
                Updated {formatMeasurementDate(measurement.createdAt)}
              </p>
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            className="text-primary hover:bg-primary/10 hover:text-primary"
            onClick={openLogMeasurementSheet}
          >
            <Plus className="size-3.5" />
            {measurement ? "Update" : "Add"}
          </Button>
        </div>

        {loadingMeasurement ? (
          <WorkoutLoader compact label="Loading body measurements..." />
        ) : !measurement ? (
          <p className="py-3 text-center text-xs text-muted-foreground">
            No measurements logged yet. Tap &ldquo;Add&rdquo; to record your
            height and weight.
          </p>
        ) : (
          <>
            {isMeasurementStale(measurement.createdAt) && (
              <div className="flex items-center justify-between gap-3 py-1">
                <p className="text-xs text-muted-foreground">
                  It&apos;s been 7+ days since your last update. Please enter
                  your updated height and weight for this workout week.
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  className="shrink-0 text-primary hover:bg-primary/10 hover:text-primary"
                  onClick={openLogMeasurementSheet}
                >
                  Update
                </Button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1 rounded-xl bg-card/60 p-3.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Ruler className="size-3.5 text-primary" />
                  Height
                </span>
                <strong className="text-lg font-bold">
                  {measurement.height !== null
                    ? `${measurement.height} cm`
                    : "—"}
                </strong>
              </div>

              <div className="flex flex-col gap-1 rounded-xl bg-card/60 p-3.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Scale className="size-3.5 text-primary" />
                  Weight
                </span>
                <strong className="text-lg font-bold">
                  {measurement.weight !== null
                    ? `${measurement.weight} kg`
                    : "—"}
                </strong>
              </div>
            </div>
          </>
        )}
      </div>

      <Button
        type="button"
        variant="ghost"
        className="w-full text-muted-foreground hover:bg-red-500/10 hover:text-red-400"
        onClick={onLogout}
      >
        <LogOut className="size-4" />
        Log out
      </Button>

      <Dialog open={sheetOpen} onOpenChange={setSheetOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Body Measurements</DialogTitle>
            <DialogDescription>
              Record your latest height (cm) and weight (kg).
            </DialogDescription>
          </DialogHeader>

          {sheetError && (
            <Alert variant="destructive">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <AlertDescription>{sheetError}</AlertDescription>
            </Alert>
          )}

          <form
            className="flex flex-col gap-3.5"
            onSubmit={(e) => void handleLogMeasurement(e)}
          >
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="measure-height">Height (cm)</Label>
                <Input
                  id="measure-height"
                  type="number"
                  step="0.01"
                  min={30}
                  max={300}
                  value={heightInput}
                  onChange={(e) => setHeightInput(e.target.value)}
                  placeholder="175.5"
                />
                {sheetFieldErrors.height && (
                  <span className="text-xs text-red-400">
                    {sheetFieldErrors.height}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="measure-weight">Weight (kg)</Label>
                <Input
                  id="measure-weight"
                  type="number"
                  step="0.01"
                  min={10}
                  max={500}
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  placeholder="72.0"
                />
                {sheetFieldErrors.weight && (
                  <span className="text-xs text-red-400">
                    {sheetFieldErrors.weight}
                  </span>
                )}
              </div>
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={savingMeasurement}
            >
              {savingMeasurement ? "Saving..." : "Save Measurements"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
