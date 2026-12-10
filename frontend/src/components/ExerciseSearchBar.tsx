import { Search, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const MUSCLE_PRESETS = [
  "All",
  "Chest",
  "Back",
  "Legs",
  "Shoulders",
  "Arms",
  "Core",
];

interface ExerciseSearchBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  selectedMuscleGroup: string;
  onMuscleGroupChange: (muscleGroup: string) => void;
  placeholder?: string;
}

export function ExerciseSearchBar({
  search,
  onSearchChange,
  selectedMuscleGroup,
  onMuscleGroupChange,
  placeholder = "Search by exercise name or muscle group...",
}: ExerciseSearchBarProps) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="relative flex items-center">
        <Search
          className="pointer-events-none absolute left-3.5 size-4 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={placeholder}
          aria-label="Search exercises by name or muscle group"
          className="bg-card pl-10 pr-10"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            aria-label="Clear search"
            className="absolute right-2 inline-flex size-7 items-center justify-center rounded-full bg-secondary text-muted-foreground hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      <div
        className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        role="group"
        aria-label="Filter by muscle group"
      >
        {MUSCLE_PRESETS.map((muscle) => {
          const active =
            (muscle === "All" && !selectedMuscleGroup) ||
            selectedMuscleGroup.toLowerCase() === muscle.toLowerCase();
          return (
            <button
              key={muscle}
              type="button"
              onClick={() =>
                onMuscleGroupChange(muscle === "All" ? "" : muscle)
              }
              className={cn(
                "min-h-8 shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                active
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {muscle}
            </button>
          );
        })}
      </div>
    </div>
  );
}
