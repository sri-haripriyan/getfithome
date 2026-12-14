import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ChevronRight,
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
import { Card, CardContent } from "@/components/ui/card";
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
      <Card>
        <CardContent className="flex items-center gap-4 p-5">
          {user.profileImageUrl && !imageError ? (
            <img
              src={user.profileImageUrl}
              alt={user.username}
              onError={() => setImageError(true)}
              referrerPolicy="no-referrer"
              className="size-16 shrink-0 rounded-full border-2 border-primary/50 object-cover"
            />
          ) : (
            <div className="grid size-16 shrink-0 place-items-center rounded-full border-2 border-primary/40 bg-primary/15 text-xl font-bold text-primary">
              {avatarInitial}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-bold tracking-tight">
              {user.username}
            </h2>
            <p className="truncate text-xs text-muted-foreground">
              {user.email}
            </p>
          </div>
        </CardContent>
      </Card>

      <button
        type="button"
        onClick={onOpenPersonalInfo}
        className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-left transition-colors hover:bg-secondary/70 active:scale-[0.99]"
      >
        <span className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-xl bg-primary/15 text-primary">
            <UserRound className="size-4.5" />
          </span>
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
        className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-left transition-colors hover:bg-secondary/70 active:scale-[0.99]"
      >
        <span className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-xl bg-primary/15 text-primary">
            <History className="size-4.5" />
          </span>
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
        className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-left transition-colors hover:bg-secondary/70 active:scale-[0.99]"
      >
        <span className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-xl bg-primary/15 text-primary">
            <Dumbbell className="size-4.5" />
          </span>
          <span>
            <span className="block text-sm font-semibold">Workout history</span>
            <span className="block text-xs text-muted-foreground">
              Completed sessions &amp; logged sets by day
            </span>
          </span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
      </button>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardContent className="flex flex-col gap-3.5 p-4">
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
              variant="outline"
              size="xs"
              onClick={openLogMeasurementSheet}
            >
              <Plus className="size-3.5" />
              {measurement ? "Update" : "Add"}
            </Button>
          </div>

          {loadingMeasurement ? (
            <WorkoutLoader compact label="Loading body measurements..." />
          ) : !measurement ? (
            <div className="rounded-xl border border-dashed border-border p-4 text-center">
              <p className="text-xs text-muted-foreground">
                No measurements logged yet. Tap &ldquo;Add&rdquo; to record your
                height and weight.
              </p>
            </div>
          ) : (
            <>
              {isMeasurementStale(measurement.createdAt) && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/10 px-3.5 py-2.5">
                  <p className="text-xs text-foreground">
                    It&apos;s been 7+ days since your last update. Please enter
                    your updated height and weight for this workout week.
                  </p>
                  <Button
                    type="button"
                    size="xs"
                    className="shrink-0"
                    onClick={openLogMeasurementSheet}
                  >
                    Update
                  </Button>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1 rounded-xl border border-border bg-background p-3.5">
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

              <div className="flex flex-col gap-1 rounded-xl border border-border bg-background p-3.5">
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
        </CardContent>
      </Card>

      <Button
        type="button"
        variant="secondary"
        className="w-full"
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
