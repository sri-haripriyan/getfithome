import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Plus,
  Trash2,
} from "lucide-react";

import { ApiClientError, deleteExercise, getExercises } from "@/api/client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Exercise } from "@/types/api";
import { ExerciseSearchBar } from "./ExerciseSearchBar";
import { WorkoutLoader } from "./WorkoutLoader";

interface ExercisesPageProps {
  onOpenCreateExercise: () => void;
  refreshSignal: number;
}

export function ExercisesPage({
  onOpenCreateExercise,
  refreshSignal,
}: ExercisesPageProps) {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [search, setSearch] = useState("");
  const [muscleGroup, setMuscleGroup] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const loadExercises = useCallback(async (query: string, muscle: string) => {
    setLoading(true);
    setError(null);
    try {
      const items = await getExercises({
        search: query,
        muscleGroup: muscle,
      });
      setExercises(items);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to load exercises.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadExercises(search, muscleGroup);
    }, 220);

    return () => window.clearTimeout(timer);
  }, [search, muscleGroup, refreshSignal, loadExercises]);

  const handleDelete = async (exercise: Exercise) => {
    setDeleteError(null);
    try {
      await deleteExercise(exercise.id);
      setExercises((prev) => prev.filter((item) => item.id !== exercise.id));
    } catch (err) {
      setDeleteError(
        err instanceof ApiClientError
          ? err.message
          : `Unable to delete "${exercise.name}".`,
      );
    }
  };

  return (
    <section className="flex flex-col gap-3.5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Exercise Library</h2>
          <p className="text-xs text-muted-foreground">
            Search by name or muscle group across your movements.
          </p>
        </div>
        <Button type="button" size="sm" onClick={onOpenCreateExercise}>
          <Plus className="size-3.5" />
          New
        </Button>
      </div>

      <ExerciseSearchBar
        search={search}
        onSearchChange={setSearch}
        selectedMuscleGroup={muscleGroup}
        onMuscleGroupChange={setMuscleGroup}
      />

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {loading ? (
        <WorkoutLoader compact label="Searching exercises..." />
      ) : exercises.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2.5 p-7 text-center">
            <div className="grid size-11 place-items-center rounded-full bg-secondary text-muted-foreground">
              <Dumbbell className="size-5" />
            </div>
            <p className="text-sm font-bold">No exercises match your search</p>
            <p className="text-xs text-muted-foreground">
              {search || muscleGroup
                ? "Try clearing your search or create a new exercise."
                : "Add your first exercise to start building workout days."}
            </p>
            <Button
              type="button"
              size="sm"
              className="mt-1"
              onClick={onOpenCreateExercise}
            >
              <Plus className="size-3.5" />
              Create Exercise
            </Button>
          </CardContent>
        </Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {exercises.map((ex) => {
            const isExpanded = expandedId === ex.id;
            return (
              <li key={ex.id}>
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0">
                        <h3 className="text-base font-semibold leading-snug">
                          {ex.name}
                        </h3>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {ex.muscleGroups.map((group) => (
                            <Badge key={group}>{group}</Badge>
                          ))}
                          {ex.equipment && (
                            <Badge variant="secondary">{ex.equipment}</Badge>
                          )}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {ex.instructions && (
                          <Button
                            type="button"
                            variant="secondary"
                            size="xs"
                            onClick={() =>
                              setExpandedId(isExpanded ? null : ex.id)
                            }
                          >
                            {isExpanded ? (
                              <>
                                Hide
                                <ChevronUp className="size-3.5" />
                              </>
                            ) : (
                              <>
                                Cues
                                <ChevronDown className="size-3.5" />
                              </>
                            )}
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="destructive"
                          size="xs"
                          onClick={() => void handleDelete(ex)}
                          aria-label={`Delete ${ex.name}`}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                    {isExpanded && ex.instructions && (
                      <p className="mt-3 whitespace-pre-wrap border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
                        {ex.instructions}
                      </p>
                    )}
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog
        open={Boolean(deleteError)}
        onOpenChange={(open) => {
          if (!open) setDeleteError(null);
        }}
      >
        <DialogContent className="sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 sm:rounded-2xl">
          <DialogHeader>
            <div className="mb-1 flex items-center gap-2 text-red-400">
              <AlertCircle className="size-5 shrink-0" />
              <DialogTitle>Cannot Delete Exercise</DialogTitle>
            </div>
            <DialogDescription className="text-sm text-foreground/90">
              {deleteError}
            </DialogDescription>
          </DialogHeader>
          <Button
            type="button"
            className="w-full"
            onClick={() => setDeleteError(null)}
          >
            Got it
          </Button>
        </DialogContent>
      </Dialog>
    </section>
  );
}
