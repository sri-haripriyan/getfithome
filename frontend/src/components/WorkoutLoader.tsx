import { Dumbbell } from "lucide-react";

import { cn } from "@/lib/utils";

interface WorkoutLoaderProps {
  label?: string;
  compact?: boolean;
}

export function WorkoutLoader({
  label = "Warming up your workout...",
  compact = false,
}: WorkoutLoaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3.5 px-4",
        compact ? "py-6" : "py-10",
      )}
      role="status"
      aria-live="polite"
    >
      <div
        className="relative grid h-24 w-36 place-items-center"
        aria-hidden="true"
      >
        <div className="absolute size-20 rounded-full border-2 border-primary/40 animate-[pulse-ring_1.3s_ease-in-out_infinite]" />
        <div className="relative z-10 flex items-center justify-center text-primary animate-[barbell-press_1.3s_cubic-bezier(0.45,0.05,0.55,0.95)_infinite]">
          <Dumbbell className="size-12 stroke-[2.2]" />
        </div>
        <div className="absolute bottom-0 flex h-3.5 items-end gap-1.5">
          <span className="w-1.5 rounded-full bg-primary animate-[rep-eq_1.3s_ease-in-out_infinite]" />
          <span className="w-1.5 rounded-full bg-primary animate-[rep-eq_1.3s_ease-in-out_0.18s_infinite]" />
          <span className="w-1.5 rounded-full bg-primary animate-[rep-eq_1.3s_ease-in-out_0.36s_infinite]" />
        </div>
      </div>
      <p className="text-center text-sm font-semibold text-muted-foreground">
        {label}
      </p>
    </div>
  );
}
