import { memo } from "react";
import {
  CalendarDays,
  CalendarPlus,
  Dumbbell,
  PlusCircle,
} from "lucide-react";

import { cn } from "@/lib/utils";

export type ActiveTab = "plans" | "exercises" | "create-plan" | "create-exercise";

const NAV_ITEMS: Array<{
  id: ActiveTab;
  label: string;
  icon: typeof CalendarDays;
}> = [
  { id: "plans", label: "Plans", icon: CalendarDays },
  { id: "exercises", label: "Exercises", icon: Dumbbell },
  { id: "create-plan", label: "New Plan", icon: CalendarPlus },
  { id: "create-exercise", label: "Add Move", icon: PlusCircle },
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
        const active = activeTab === item.id;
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
