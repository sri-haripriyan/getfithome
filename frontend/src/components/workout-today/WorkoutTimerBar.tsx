import { memo, useEffect, useState, type MutableRefObject } from "react";
import { Pause, Play, RotateCcw, Square, Timer } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export type SessionStatus = "idle" | "running" | "paused" | "completed";

function formatDuration(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");

  return hrs > 0
    ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}`
    : `${pad(mins)}:${pad(secs)}`;
}

interface WorkoutTimerBarProps {
  status: SessionStatus;
  completedCount: number;
  totalCount: number;
  elapsedSecondsRef: MutableRefObject<number>;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onReset: () => void;
}

export const WorkoutTimerBar = memo(function WorkoutTimerBar({
  status,
  completedCount,
  totalCount,
  elapsedSecondsRef,
  onStart,
  onPause,
  onResume,
  onStop,
  onReset,
}: WorkoutTimerBarProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (status !== "running") {
      return;
    }

    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        elapsedSecondsRef.current = next;
        return next;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [status, elapsedSecondsRef]);

  const handleStartClick = () => {
    elapsedSecondsRef.current = 0;
    setElapsedSeconds(0);
    onStart();
  };

  const handleResetClick = () => {
    elapsedSecondsRef.current = 0;
    setElapsedSeconds(0);
    onReset();
  };

  if (status === "idle") {
    return (
      <Button type="button" className="w-full" onClick={handleStartClick}>
        <Play className="size-4 fill-current" />
        Start
      </Button>
    );
  }

  return (
    <Card className="border-primary/40 bg-primary/10">
      <CardContent className="flex flex-col gap-3 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-lg bg-primary/20 text-primary">
              <Timer className="size-4" />
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {status === "running"
                  ? "Workout Timer"
                  : status === "paused"
                    ? "Timer Paused"
                    : "Workout Finished"}
              </p>
              <p
                className="font-mono text-xl font-bold leading-none text-foreground"
                aria-live="off"
              >
                {formatDuration(elapsedSeconds)}
              </p>
            </div>
          </div>

          <span className="text-xs font-semibold text-primary">
            {completedCount}/{totalCount} done
          </span>
        </div>

        <div className="flex items-center gap-2">
          {status === "running" && (
            <>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="flex-1"
                onClick={onPause}
              >
                <Pause className="size-3.5" />
                Pause timer
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="flex-1"
                onClick={onStop}
              >
                <Square className="size-3.5 fill-current" />
                Stop timer
              </Button>
            </>
          )}

          {status === "paused" && (
            <>
              <Button
                type="button"
                size="sm"
                className="flex-1"
                onClick={onResume}
              >
                <Play className="size-3.5 fill-current" />
                Resume
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="flex-1"
                onClick={onStop}
              >
                <Square className="size-3.5 fill-current" />
                Stop timer
              </Button>
            </>
          )}

          {status === "completed" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full"
              onClick={handleResetClick}
            >
              <RotateCcw className="size-3.5" />
              Start New Session
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
});
