"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { currentUser, useStore } from "@/lib/store";

/**
 * Demo-only route guard. There is no server session: the signed-in user lives in localStorage.
 * This keeps the demo honest about which screens a role may open, but it is not security.
 */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const state = useStore();
  const pathname = usePathname();
  const router = useRouter();
  const isPublic = pathname === "/login" || pathname === "/demo" || pathname.startsWith("/narrate/");
  const user = state ? currentUser(state) : null;

  useEffect(() => {
    if (!state) return;
    // The live demo link opens on the Demo Tour's two Journeys; other pages still ask to sign in.
    if (!user && !isPublic) router.replace(pathname === "/" ? "/demo" : "/login");
    if (user && pathname === "/login") router.replace("/");
  }, [state, user, isPublic, pathname, router]);

  if (!state) return null;
  if (!user && !isPublic) return null;
  return <>{children}</>;
}
