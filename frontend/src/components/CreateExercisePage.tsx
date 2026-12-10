import { useState, type FormEvent } from "react";
import { AlertCircle, ArrowLeft, Check } from "lucide-react";

import { ApiClientError, createExercise } from "@/api/client";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
  const [muscleGroup, setMuscleGroup] = useState("");
  const [equipment, setEquipment] = useState("");
  const [instructions, setInstructions] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    if (!name.trim()) {
      setFieldErrors({ name: "Exercise name is required" });
      return;
    }

    setSubmitting(true);
    try {
      const created = await createExercise({
        name: name.trim(),
        muscleGroup: muscleGroup.trim() || null,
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

  if (submitting) {
    return <WorkoutLoader label="Saving new exercise to your library..." />;
  }

  return (
    <section className="flex flex-col gap-3.5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Create Exercise</h2>
          <p className="text-xs text-muted-foreground">
            Add a movement you can reuse in any 7-day workout plan.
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
              <Label htmlFor="exercise-muscle">Muscle Group</Label>
              <div className="flex flex-wrap gap-1.5">
                {MUSCLE_GROUPS.map((group) => {
                  const active =
                    muscleGroup.toLowerCase() === group.toLowerCase();
                  return (
                    <button
                      key={group}
                      type="button"
                      onClick={() =>
                        setMuscleGroup((prev) => (prev === group ? "" : group))
                      }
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
              <Input
                id="exercise-muscle"
                type="text"
                value={muscleGroup}
                maxLength={100}
                onChange={(e) => setMuscleGroup(e.target.value)}
                placeholder="Or type a muscle group (e.g. Glutes)"
              />
              {fieldErrors.muscleGroup && (
                <span className="text-xs text-red-400">
                  {fieldErrors.muscleGroup}
                </span>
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
