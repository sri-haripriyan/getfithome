import { useState, type FormEvent, type KeyboardEvent } from "react";
import { AlertCircle, ArrowLeft, Check, Plus, X } from "lucide-react";

import { ApiClientError, createExercise } from "@/api/client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { Exercise } from "@/types/api";
import { WorkoutLoader } from "./WorkoutLoader";

const MUSCLE_GROUPS = [
  "Chest",
  "Back",
  "Legs",
  "Shoulders",
  "Arms",
  "Core",
  "Glutes",
  "Calves",
  "Full Body",
];

const EQUIPMENT_OPTIONS = [
  "Bodyweight",
  "Dumbbell",
  "Barbell",
  "Kettlebell",
  "Resistance Band",
  "Pull-up Bar",
  "Machine",
];

interface CreateExercisePageProps {
  onCreated: (exercise: Exercise) => void;
  onCancel: () => void;
}

export function CreateExercisePage({
  onCreated,
  onCancel,
}: CreateExercisePageProps) {
  const [name, setName] = useState("");
  const [selectedMuscleGroups, setSelectedMuscleGroups] = useState<string[]>(
    [],
  );
  const [customMuscleInput, setCustomMuscleInput] = useState("");
  const [equipment, setEquipment] = useState("");
  const [instructions, setInstructions] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const toggleMuscleGroup = (group: string) => {
    setSelectedMuscleGroups((prev) => {
      const exists = prev.some(
        (item) => item.toLowerCase() === group.toLowerCase(),
      );
      if (exists) {
        return prev.filter(
          (item) => item.toLowerCase() !== group.toLowerCase(),
        );
      }
      return [...prev, group];
    });
  };

  const addCustomMuscleGroups = (rawValue: string): string[] => {
    const additions = rawValue
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);

    if (additions.length === 0) {
      return selectedMuscleGroups;
    }

    const next = [...selectedMuscleGroups];
    for (const item of additions) {
      if (!next.some((g) => g.toLowerCase() === item.toLowerCase())) {
        next.push(item);
      }
    }
    setSelectedMuscleGroups(next);
    setCustomMuscleInput("");
    return next;
  };

  const handleCustomInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      addCustomMuscleGroups(customMuscleInput);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    if (!name.trim()) {
      setFieldErrors({ name: "Exercise name is required" });
      return;
    }

    const finalMuscleGroups = customMuscleInput.trim()
      ? addCustomMuscleGroups(customMuscleInput)
      : selectedMuscleGroups;

    setSubmitting(true);
    try {
      const created = await createExercise({
        name: name.trim(),
        muscleGroups: finalMuscleGroups,
        equipment: equipment.trim() || null,
        instructions: instructions.trim() || null,
      });
      onCreated(created);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
        setFieldErrors(error.fieldErrors);
      } else {
        setErrorMessage("Could not create exercise. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const muscleGroupError =
    fieldErrors.muscleGroups ??
    Object.entries(fieldErrors).find(([key]) =>
      key.startsWith("muscleGroups["),
    )?.[1];

  if (submitting) {
    return <WorkoutLoader label="Saving new exercise to your library..." />;
  }

  return (
    <section className="flex flex-col gap-3.5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Create Exercise</h2>
          <p className="text-xs text-muted-foreground">
            Select one or more muscle groups and reuse in any workout plan.
          </p>
        </div>
        <Button type="button" variant="secondary" size="sm" onClick={onCancel}>
          <ArrowLeft className="size-3.5" />
          Back
        </Button>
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
              <Label htmlFor="exercise-name">
                Exercise Name <span className="text-primary">*</span>
              </Label>
              <Input
                id="exercise-name"
                type="text"
                value={name}
                maxLength={150}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Incline Dumbbell Press"
                required
              />
              {fieldErrors.name && (
                <span className="text-xs text-red-400">{fieldErrors.name}</span>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="exercise-muscle">Muscle Groups (multi-select)</Label>
                {selectedMuscleGroups.length > 0 && (
                  <span className="text-[11px] font-semibold text-primary">
                    {selectedMuscleGroups.length} selected
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {MUSCLE_GROUPS.map((group) => {
                  const active = selectedMuscleGroups.some(
                    (item) => item.toLowerCase() === group.toLowerCase(),
                  );
                  return (
                    <button
                      key={group}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleMuscleGroup(group)}
                      className={cn(
                        "inline-flex min-h-8 items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                        active
                          ? "border-primary bg-primary/15 text-primary"
                          : "border-border bg-background text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {active && <Check className="size-3" />}
                      {group}
                    </button>
                  );
                })}
              </div>

              {selectedMuscleGroups.length > 0 && (
                <div
                  className="flex flex-wrap gap-1.5 rounded-xl border border-border bg-background/60 p-2.5"
                  aria-label="Selected muscle groups"
                >
                  {selectedMuscleGroups.map((group) => (
                    <Badge key={group} className="pr-1.5">
                      <span>{group}</span>
                      <button
                        type="button"
                        onClick={() => toggleMuscleGroup(group)}
                        aria-label={`Remove ${group}`}
                        className="ml-0.5 inline-flex size-4 items-center justify-center rounded-full hover:bg-primary/25"
                      >
                        <X className="size-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}

              <div className="flex gap-2">
                <Input
                  id="exercise-muscle"
                  type="text"
                  value={customMuscleInput}
                  maxLength={100}
                  onChange={(e) => setCustomMuscleInput(e.target.value)}
                  onKeyDown={handleCustomInputKeyDown}
                  placeholder="Add custom group (e.g. Forearms, Traps)"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => addCustomMuscleGroups(customMuscleInput)}
                  disabled={!customMuscleInput.trim()}
                >
                  <Plus className="size-4" />
                  Add
                </Button>
              </div>
              {muscleGroupError && (
                <span className="text-xs text-red-400">{muscleGroupError}</span>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="exercise-equipment">Equipment</Label>
              <div className="flex flex-wrap gap-1.5">
                {EQUIPMENT_OPTIONS.map((item) => {
                  const active = equipment.toLowerCase() === item.toLowerCase();
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() =>
                        setEquipment((prev) => (prev === item ? "" : item))
                      }
                      className={cn(
                        "inline-flex min-h-8 items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                        active
                          ? "border-primary bg-primary/15 text-primary"
                          : "border-border bg-background text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {active && <Check className="size-3" />}
                      {item}
                    </button>
                  );
                })}
              </div>
              <Input
                id="exercise-equipment"
                type="text"
                value={equipment}
                maxLength={100}
                onChange={(e) => setEquipment(e.target.value)}
                placeholder="Or type equipment (e.g. TRX)"
              />
              {fieldErrors.equipment && (
                <span className="text-xs text-red-400">
                  {fieldErrors.equipment}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="exercise-instructions">
                Instructions / Form Cues
              </Label>
              <Textarea
                id="exercise-instructions"
                rows={4}
                value={instructions}
                maxLength={10000}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Control the eccentric for 2 seconds, drive elbows back..."
              />
              {fieldErrors.instructions && (
                <span className="text-xs text-red-400">
                  {fieldErrors.instructions}
                </span>
              )}
            </div>

            <Button type="submit" className="w-full">
              Save Exercise
            </Button>
          </form>
        </CardContent>
      </Card>
    </section>
  );
}
