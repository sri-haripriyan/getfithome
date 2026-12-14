import { memo } from "react";
import { ClipboardList, Dumbbell, Flame, User } from "lucide-react";

import { cn } from "@/lib/utils";

export type ActiveTab =
  | "workout"
  | "exercises"
  | "create-plan"
  | "create-exercise"
  | "my-plans"
  | "profile"
  | "personal-info"
  | "workout-history";

const NAV_ITEMS: Array<{
  id: ActiveTab;
  label: string;
  icon: typeof Flame;
  matches?: ActiveTab[];
}> = [
  { id: "workout", label: "Workout", icon: Flame },
  {
    id: "exercises",
    label: "Exercises",
    icon: Dumbbell,
    matches: ["exercises", "create-exercise"],
  },
  {
    id: "my-plans",
    label: "My Plans",
    icon: ClipboardList,
    matches: ["my-plans", "create-plan"],
  },
  {
    id: "profile",
    label: "Profile",
    icon: User,
    matches: ["profile", "personal-info", "workout-history"],
  },
];

interface BottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
}

export const BottomNav = memo(function BottomNav({
  activeTab,
  onSelectTab,
}: BottomNavProps) {
  return (
    <nav
      className="fixed bottom-0 left-1/2 z-25 grid w-full max-w-[480px] -translate-x-1/2 grid-cols-4 gap-1 border-t border-border bg-background/95 px-2 pt-1.5 pb-[calc(0.45rem+env(safe-area-inset-bottom))] backdrop-blur-md"
      aria-label="Primary navigation"
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = item.matches
          ? item.matches.includes(activeTab)
          : activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTab(item.id)}
            className={cn(
              "flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold transition-colors",
              active
                ? "bg-primary/15 text-primary"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-4" />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
});
