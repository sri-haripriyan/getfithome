import { memo, useState } from "react";
import { Dumbbell, LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { AuthenticatedUser } from "@/types/api";

interface AppHeaderProps {
  user: AuthenticatedUser;
  onLogout: () => void;
}

export const AppHeader = memo(function AppHeader({
  user,
  onLogout,
}: AppHeaderProps) {
  const [imageError, setImageError] = useState(false);
  const avatarInitial = (user.username || user.email || "U")
    .slice(0, 1)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-border bg-background/90 px-4 py-3 backdrop-blur-md">
      <div className="inline-flex items-center gap-2">
        <span
          className="grid size-8 place-items-center rounded-xl bg-gradient-to-br from-primary to-emerald-400 text-primary-foreground"
          aria-hidden="true"
        >
          <Dumbbell className="size-4 stroke-[2.5]" />
        </span>
        <span className="text-base font-bold tracking-tight">GetFitHome</span>
      </div>

      <div className="flex items-center gap-1.5">
        <span
          className="inline-flex max-w-[140px] items-center gap-1.5 rounded-full border border-border bg-card py-1 pl-1 pr-2.5"
          title={user.email}
        >
          {user.profileImageUrl && !imageError ? (
            <img
              src={user.profileImageUrl}
              alt={user.username}
              onError={() => setImageError(true)}
              referrerPolicy="no-referrer"
              className="size-6 shrink-0 rounded-full object-cover"
            />
          ) : (
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary/15 text-xs font-bold text-primary">
              {avatarInitial}
            </span>
          )}
          <span className="truncate text-xs font-medium">{user.username}</span>
        </span>
        <Button
          type="button"
          variant="secondary"
          size="xs"
          onClick={onLogout}
          aria-label="Log out"
        >
          <LogOut className="size-3.5" />
        </Button>
      </div>
    </header>
  );
});
