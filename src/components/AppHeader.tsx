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
      <div className="mx-auto max-w-7xl px-4 py-2 sm:grid sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:gap-x-3 sm:gap-y-2 sm:py-3">
        <Link to="/library" className="row-span-2 flex items-center self-center font-display text-sm font-semibold">
          <img src={logo.url} alt="Mater Dei Hospital CPG logo" className="h-14 w-auto sm:h-20 xl:h-24" />
          <span className="sr-only">MDH CPG</span>
        </Link>

        <nav className="@container flex min-w-0 flex-nowrap items-center justify-between gap-1 [&_a]:h-9 [&_a]:max-w-full [&_a]:gap-1.5 [&_a]:px-2 [&_a]:font-medium [&_a]:text-[11px] [&_button]:h-9 [&_button]:px-2 [&_button]:text-[11px] @min-[820px]:[&_a]:text-xs @min-[820px]:[&_button]:text-xs @min-[910px]:[&_a]:text-sm @min-[910px]:[&_button]:text-sm">
          <Button asChild variant="ghost" size="sm" aria-label="User profile">
            <Link to="/profile" title="Profile">
              <User className="size-4" />
              <span className="hidden max-w-[12rem] truncate @min-[320px]:inline">{displayName}</span>
            </Link>
          </Button>

          {isHead && (
            <Button asChild variant="ghost" size="sm">
              <Link to="/department-approvals" title="Department approvals">
                <ClipboardCheck className="size-4" />
                <span className="hidden @min-[1060px]:inline">Department approvals</span>
              </Link>
            </Button>
          )}
          {isAdmin && (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link to="/cpg-approvals" title="New guideline applications">
                  <ShieldCheck className="size-4" />
                  <span className="hidden @min-[480px]:inline">New guideline applications</span>
                </Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link to="/manage" search={{ from: undefined }} title="Manage repository">
                  <FolderCog className="size-4" />
                  <span className="hidden @min-[590px]:inline">Manage repository</span>
                </Link>
              </Button>
            </>
          )}

          <Button asChild variant="ghost" size="sm">
            <Link to="/demo" title="Demo users">
              <Users className="size-4" />
              <span className="hidden @min-[670px]:inline">Demo users</span>
            </Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link to="/favourites" title="Favourites">
              <Star className="size-4" />
              <span className="hidden @min-[735px]:inline">Favourites</span>
            </Link>
          </Button>
          <span aria-hidden className="mx-1 h-6 w-px bg-border" />
          <Button variant="ghost" size="sm" onClick={signOut} aria-label="Sign out">
            <LogOut className="size-4" />
          </Button>
        </nav>

        <div className="min-w-0">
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
      </div>
    </header>
  );
}
