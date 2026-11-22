import logo from "@/assets/mdh-cpg-logo-mark.png.asset.json";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ClipboardCheck, FolderCog, LogOut, Search, ShieldCheck, Star, User, Users } from "lucide-react";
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
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-1 px-4 sm:h-24 sm:gap-3">
        <Link to="/library" className="flex items-center gap-2 font-display text-sm font-semibold">
          <img src={logo.url} alt="Mater Dei Hospital CPG logo" className="h-11 w-auto sm:h-20" />
          <span className="sr-only">MDH CPG</span>
        </Link>

        <nav className="ml-auto flex items-center gap-1 sm:gap-2 [&_a]:h-9 [&_a]:gap-2 [&_a]:px-3 [&_a]:font-medium [&_button]:h-9 [&_button]:px-3 [&_a]:max-sm:px-2 [&_button]:max-sm:px-2">
          <Button asChild variant="ghost" size="sm" aria-label="User profile">
            <Link to="/profile">
              <User className="size-4" />
              <span className="hidden max-w-[12rem] truncate md:inline">{displayName}</span>
            </Link>
          </Button>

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
          <span aria-hidden className="mx-1 h-6 w-px bg-border" />
          <Button variant="ghost" size="sm" onClick={signOut} aria-label="Sign out">
            <LogOut className="size-4" />
          </Button>
        </nav>
      </div>

      <div className="mx-auto max-w-6xl px-4 pb-3">
        <Button
          variant="outline"
          aria-label="Search all guidelines"
          onClick={onOpenSearch}
          className="flex h-11 w-full items-center justify-start gap-3 bg-card px-4 text-muted-foreground"
        >
          <Search className="size-4 shrink-0" />
          <span className="truncate">Search guidelines…</span>
        </Button>
      </div>
    </header>
  );
}
