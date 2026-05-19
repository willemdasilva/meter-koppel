"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

// ─── Auth Hook ──────────────────────────────────────────────────────────────

export function useAuth() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetch("/api/auth/me")
      .then(r => r.json())
      .then(d => { setUser(d.user || null); })
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const logout = async () => {
    await fetch("/api/auth/me", { method: "DELETE" });
    router.replace("/login");
  };

  return { user, loading, logout, isAdmin: user?.role === "ADMIN" };
}

// ─── Header Component ───────────────────────────────────────────────────────

export function AppHeader({ title, showBack, backPath }: { title?: string; showBack?: boolean; backPath?: string }) {
  const { user, logout, isAdmin } = useAuth();
  const router = useRouter();

  return (
    <header className="sticky top-0 z-50 border-b bg-white/80 backdrop-blur-md">
      <div className="max-w-lg mx-auto px-4 flex h-14 items-center gap-3">
        {showBack && (
          <button onClick={() => backPath ? router.push(backPath) : router.back()} className="p-1.5 -ml-1.5 rounded-lg hover:bg-gray-100">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          </button>
        )}
        {title ? (
          <h1 className="font-semibold text-base truncate">{title}</h1>
        ) : (
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
            <span className="font-semibold">Meter Koppel</span>
          </div>
        )}
        <div className="ml-auto flex items-center gap-2">
          {user && (
            <>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium hidden sm:inline">
                {isAdmin ? "Werkvoorbereider" : "Monteur"}
              </span>
              <span className="text-xs text-gray-500 truncate max-w-[80px]">{user.name}</span>
              <button onClick={logout} className="text-xs text-gray-400 hover:text-gray-600 ml-1">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

// ─── Status helpers ─────────────────────────────────────────────────────────

export function getStatus(addr: { energyMeterLinked?: string | null; waterMeterLinked?: string | null }) {
  const hasE = !!addr.energyMeterLinked;
  const hasW = !!addr.waterMeterLinked;
  if (hasE && hasW) return "linked";
  if (hasE || hasW) return "partial";
  return "pending";
}

export function StatusBadge({ status }: { status: string }) {
  const styles = {
    linked: "bg-green-100 text-green-700",
    partial: "bg-yellow-100 text-yellow-700",
    pending: "bg-gray-100 text-gray-500",
  };
  const labels = { linked: "Volledig", partial: "Deels", pending: "Open" };
  return (
    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${styles[status as keyof typeof styles] || styles.pending}`}>
      {labels[status as keyof typeof labels] || "Open"}
    </span>
  );
}
