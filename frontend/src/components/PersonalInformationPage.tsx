import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, ArrowLeft, Check } from "lucide-react";

import { ApiClientError, getProfile, updateProfile } from "@/api/client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { WorkoutLoader } from "@/components/WorkoutLoader";
import { cn } from "@/lib/utils";
import type { ExperienceLevel, Gender, UserProfile } from "@/types/api";

const GENDER_OPTIONS: Array<{ value: Gender; label: string }> = [
  { value: "MALE", label: "Male" },
  { value: "FEMALE", label: "Female" },
  { value: "OTHER", label: "Other" },
  { value: "PREFER_NOT_TO_SAY", label: "Prefer not to say" },
];

const EXPERIENCE_OPTIONS: Array<{ value: ExperienceLevel; label: string }> = [
  { value: "BEGINNER", label: "Beginner" },
  { value: "INTERMEDIATE", label: "Intermediate" },
  { value: "ADVANCED", label: "Advanced" },
];

const GOAL_PRESETS = [
  "Build Muscle",
  "Lose Fat",
  "Gain Strength",
  "Endurance",
  "General Fitness",
];

interface PersonalInformationPageProps {
  onBack: () => void;
  onProfileUpdated: (profile: UserProfile) => void;
}

export function PersonalInformationPage({
  onBack,
  onProfileUpdated,
}: PersonalInformationPageProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState<Gender | null>(null);
  const [experienceLevel, setExperienceLevel] =
    useState<ExperienceLevel | null>(null);
  const [fitnessGoal, setFitnessGoal] = useState("");

  useEffect(() => {
    let cancelled = false;

    getProfile()
      .then((profile) => {
        if (cancelled) return;
        setEmail(profile.email);
        setUsername(profile.username);
        setDateOfBirth(profile.dateOfBirth ?? "");
        setGender(profile.gender);
        setExperienceLevel(profile.experienceLevel);
        setFitnessGoal(profile.fitnessGoal ?? "");
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMessage(
            err instanceof ApiClientError
              ? err.message
              : "Failed to load personal information.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    if (!username.trim()) {
      setFieldErrors({ username: "Name is required" });
      return;
    }

    setSaving(true);
    try {
      const updated = await updateProfile({
        username: username.trim(),
        dateOfBirth: dateOfBirth || null,
        gender,
        experienceLevel,
        fitnessGoal: fitnessGoal.trim() || null,
      });
      onProfileUpdated(updated);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
        setFieldErrors(err.fieldErrors);
      } else {
        setErrorMessage("Could not update personal information.");
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <WorkoutLoader label="Loading personal information..." />;
  }

  return (
    <section className="flex flex-col gap-3.5">
      <div className="flex items-center gap-3">
        <Button type="button" variant="secondary" size="sm" onClick={onBack}>
          <ArrowLeft className="size-4" />
          Back
        </Button>
        <div>
          <h2 className="text-lg font-bold tracking-tight">
            Personal Information
          </h2>
          <p className="text-xs text-muted-foreground">
            Update your profile details below.
          </p>
        </div>
      </div>

      {errorMessage && (
        <Alert variant="destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardContent className="p-4">
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => void handleSubmit(e)}
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="profile-name">
                Name <span className="text-primary">*</span>
              </Label>
              <Input
                id="profile-name"
                type="text"
                value={username}
                maxLength={100}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
              {fieldErrors.username && (
                <span className="text-xs text-red-400">
                  {fieldErrors.username}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="profile-email">Email</Label>
              <Input
                id="profile-email"
                type="email"
                value={email}
                disabled
                readOnly
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="profile-dob">Date of Birth</Label>
              <Input
                id="profile-dob"
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
              />
              {fieldErrors.dateOfBirth && (
                <span className="text-xs text-red-400">
                  {fieldErrors.dateOfBirth}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <Label>Gender</Label>
              <div className="flex flex-wrap gap-1.5">
                {GENDER_OPTIONS.map((option) => {
                  const active = gender === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() =>
                        setGender((prev) =>
                          prev === option.value ? null : option.value,
                        )
                      }
                      className={cn(
                        "inline-flex min-h-8 items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                        active
                          ? "border-primary bg-primary/15 text-primary"
                          : "border-border bg-background text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {active && <Check className="size-3" />}
                      {option.label}
                    </button>
                  );
                })}
              </div>
              {fieldErrors.gender && (
                <span className="text-xs text-red-400">
                  {fieldErrors.gender}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <Label>Experience Level</Label>
              <div className="grid grid-cols-3 gap-2">
                {EXPERIENCE_OPTIONS.map((option) => {
                  const active = experienceLevel === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() =>
                        setExperienceLevel((prev) =>
                          prev === option.value ? null : option.value,
                        )
                      }
                      className={cn(
                        "min-h-10 rounded-xl border px-2 py-2 text-xs font-semibold transition-colors",
                        active
                          ? "border-primary bg-primary/15 text-primary"
                          : "border-border bg-background text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
              {fieldErrors.experienceLevel && (
                <span className="text-xs text-red-400">
                  {fieldErrors.experienceLevel}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="profile-goal">Fitness Goal</Label>
              <div className="flex flex-wrap gap-1.5">
                {GOAL_PRESETS.map((goal) => {
                  const active =
                    fitnessGoal.toLowerCase() === goal.toLowerCase();
                  return (
                    <button
                      key={goal}
                      type="button"
                      onClick={() =>
                        setFitnessGoal((prev) => (prev === goal ? "" : goal))
                      }
                      className={cn(
                        "inline-flex min-h-8 items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                        active
                          ? "border-primary bg-primary/15 text-primary"
                          : "border-border bg-background text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {active && <Check className="size-3" />}
                      {goal}
                    </button>
                  );
                })}
              </div>
              <Input
                id="profile-goal"
                type="text"
                value={fitnessGoal}
                maxLength={50}
                onChange={(e) => setFitnessGoal(e.target.value)}
                placeholder="Or enter your own goal"
              />
              {fieldErrors.fitnessGoal && (
                <span className="text-xs text-red-400">
                  {fieldErrors.fitnessGoal}
                </span>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={saving}>
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </section>
  );
}
