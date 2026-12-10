import {
  AlertCircle,
  ArrowRight,
  Clock,
  Dumbbell,
  Search,
  ShieldCheck,
  Target,
} from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface LandingPageProps {
  onGoogleLogin: () => void;
  authError: string | null;
  sessionExpired: boolean;
}

const PREVIEW_WEEK = [
  { label: "M", rest: false },
  { label: "T", rest: false },
  { label: "W", rest: false },
  { label: "T", rest: true },
  { label: "F", rest: false },
  { label: "S", rest: false },
  { label: "S", rest: true },
];

export function LandingPage({
  onGoogleLogin,
  authError,
  sessionExpired,
}: LandingPageProps) {
  return (
    <div className="flex min-h-svh flex-col gap-5 px-4 pb-8 pt-4">
      <header className="flex items-center justify-between pt-1">
        <div className="inline-flex items-center gap-2.5">
          <span
            className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-emerald-400 text-primary-foreground shadow-sm"
            aria-hidden="true"
          >
            <Dumbbell className="size-4.5 stroke-[2.5]" />
          </span>
          <span className="text-lg font-bold tracking-tight">GetFitHome</span>
        </div>
        <Badge variant="secondary" className="uppercase tracking-wider">
          Mobile Fitness
        </Badge>
      </header>

      <main className="flex flex-1 flex-col gap-4">
        {authError && (
          <Alert variant="destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <AlertDescription>{authError}</AlertDescription>
          </Alert>
        )}

        {sessionExpired && (
          <Alert variant="warning" role="status">
            <Clock className="mt-0.5 size-4 shrink-0" />
            <AlertDescription>
              Your session expired. Sign in with Google again to continue.
            </AlertDescription>
          </Alert>
        )}

        <Card className="overflow-hidden rounded-3xl bg-gradient-to-br from-secondary via-card to-card">
          <CardContent className="flex flex-col gap-3.5 p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
              Train Anywhere • Zero Fluff
            </p>
            <h1 className="text-[1.75rem] font-bold leading-[1.15] tracking-tight">
              Your 7-day home workout planner, built for your thumb.
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Build a custom exercise library, organize a 7-day training &amp;
              rest split, and dial in sets, reps, and rest times in seconds.
            </p>

            <Button
              type="button"
              size="default"
              className="mt-1 w-full gap-2.5 text-sm"
              onClick={onGoogleLogin}
            >
              <ShieldCheck className="size-4.5" />
              Continue with Google
              <ArrowRight className="size-4" />
            </Button>

            <p className="text-center text-xs text-muted-foreground">
              Secured via Google OAuth &amp; HttpOnly session cookies.
            </p>
          </CardContent>
        </Card>

        <section className="flex flex-col gap-3" aria-label="App highlights">
          <Card>
            <CardContent className="flex flex-col gap-3 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                <span className="size-2 rounded-full bg-primary" />
                <span>7-Day Split Preview</span>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {PREVIEW_WEEK.map((day, idx) => (
                  <div
                    key={`${day.label}-${idx}`}
                    className={
                      day.rest
                        ? "flex flex-col items-center gap-0.5 rounded-xl border border-border bg-secondary px-1 py-2 text-xs font-bold text-muted-foreground"
                        : "flex flex-col items-center gap-0.5 rounded-xl border border-primary/40 bg-primary/15 px-1 py-2 text-xs font-bold text-primary"
                    }
                  >
                    <span>{day.label}</span>
                    <span className="text-[10px] font-medium">
                      {day.rest ? "Rest" : "Train"}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-2 gap-3">
            <Card>
              <CardContent className="flex flex-col gap-1.5 p-3.5">
                <Search className="size-4 text-primary" />
                <h2 className="text-sm font-semibold">Exercise Search</h2>
                <p className="text-xs text-muted-foreground">
                  Filter instantly by exercise name or muscle group.
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex flex-col gap-1.5 p-3.5">
                <Target className="size-4 text-primary" />
                <h2 className="text-sm font-semibold">Custom Targets</h2>
                <p className="text-xs text-muted-foreground">
                  Set order, sets, reps, and rest timers per training day.
                </p>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>
    </div>
  );
}
