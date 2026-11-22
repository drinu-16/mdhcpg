import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ClipboardCheck, FolderCog, LogOut, Search, ShieldCheck, Star, Stethoscope, User, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/hooks/useProfile";
import { useAuth } from "@/hooks/useAuth";
import { useDepartmentHead } from "@/hooks/useDepartmentHead";

export function AppHeader({ onOpenSearch }: { onOpenSearch: () => void }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: profile } = useProfile();
  const { isAdmin } = useAuth();
  const { isHead } = useDepartmentHead();
  const displayName = profile?.full_name?.trim() || "Profile";

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-1 px-4 sm:gap-3">
        <Link to="/library" className="flex items-center gap-2 font-display text-sm font-semibold">
          <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Stethoscope className="size-4" />
          </span>
          <span className="hidden sm:inline">MDH CPG</span>
        </Link>

        <Button asChild variant="ghost" size="sm" aria-label="User profile">
          <Link to="/profile">
            <User className="size-4" />
            <span className="hidden max-w-[14rem] truncate md:inline">{displayName}</span>
          </Link>
        </Button>

        <Button
          variant="outline"
          aria-label="Search all guidelines"
          onClick={onOpenSearch}
          className="ml-auto flex size-9 shrink-0 items-center gap-2 bg-card px-2 text-muted-foreground sm:w-auto sm:min-w-0 sm:max-w-xl sm:flex-1 sm:px-3"
        >
          <Search className="size-4" />
          <span className="hidden truncate sm:inline">Search guidelines…</span>
        </Button>

        <nav className="flex items-center gap-0 sm:gap-1 [&_a]:max-sm:px-2 [&_button]:max-sm:px-2">
          {isHead && (
            <Button asChild variant="ghost" size="sm">
              <Link to="/department-approvals">
                <ClipboardCheck className="size-4" />
                <span className="hidden lg:inline">Department approvals</span>
              </Link>
            </Button>
          )}
          {isAdmin && (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link to="/cpg-approvals">
                  <ShieldCheck className="size-4" />
                  <span className="hidden lg:inline">New guideline applications</span>
                </Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link to="/manage" search={{ from: undefined }}>
                  <FolderCog className="size-4" />
                  <span className="hidden lg:inline">Manage repository</span>
                </Link>
              </Button>
            </>
          )}


          <Button asChild variant="ghost" size="sm">
            <Link to="/demo">
              <Users className="size-4" />
              <span className="hidden lg:inline">Demo users</span>
            </Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link to="/favourites">
              <Star className="size-4" />
              <span className="hidden md:inline">Favourites</span>
            </Link>
          </Button>
          <Button variant="ghost" size="sm" onClick={signOut} aria-label="Sign out">
            <LogOut className="size-4" />
          </Button>
        </nav>

      </div>
    </header>
  );
}
