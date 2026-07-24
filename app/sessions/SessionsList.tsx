"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Laptop, Loader2, LogOut, Smartphone, Tablet } from "lucide-react";
import type { ActiveSession } from "@/lib/loginradius";

type Session = ActiveSession & { isCurrent: boolean };

function DeviceIcon({ deviceType }: { deviceType: string }) {
  const type = deviceType?.toLowerCase();
  if (type === "mobile") return <Smartphone className="h-5 w-5 text-emerald-600" />;
  if (type === "tablet") return <Tablet className="h-5 w-5 text-emerald-600" />;
  return <Laptop className="h-5 w-5 text-emerald-600" />;
}

export default function SessionsList({ sessions }: { sessions: Session[] }) {
  const router = useRouter();
  const [revokingToken, setRevokingToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRevoke = async (session: Session) => {
    const confirmMessage = session.isCurrent
      ? "This will sign you out of your current session. Continue?"
      : "This will sign out that device. Continue?";

    if (!confirm(confirmMessage)) {
      return;
    }

    setRevokingToken(session.AccessToken);
    setError(null);

    try {
      const response = await fetch("/api/auth/sessions/revoke", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionToken: session.AccessToken }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data?.message || "Failed to revoke session.");
        return;
      }

      if (data?.isCurrentSession) {
        router.push("/auth/email");
        return;
      }

      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setRevokingToken(null);
    }
  };

  if (sessions.length === 0) {
    return <p className="text-sm text-muted-foreground">No active sessions found.</p>;
  }

  return (
    <div className="space-y-4">
      {error && <p className="text-sm text-destructive">{error}</p>}

      <ul className="divide-y rounded-lg border">
        {sessions.map((session) => (
          <li
            key={session.AccessToken}
            className="flex items-center justify-between gap-3 p-4"
          >
            <div className="flex items-start gap-3">
              <DeviceIcon deviceType={session.DeviceType} />
              <div>
                <div className="font-medium flex items-center gap-2">
                  {session.Browser || "Unknown browser"} on {session.Os || "Unknown OS"}
                  {session.isCurrent && (
                    <span className="text-xs rounded-full bg-emerald-100 text-emerald-700 px-2 py-0.5">
                      This device
                    </span>
                  )}
                </div>
                <div className="text-sm text-muted-foreground">
                  {[session.City, session.Country].filter(Boolean).join(", ") || "Unknown location"}
                  {session.Ip ? ` · ${session.Ip}` : ""}
                </div>
                <div className="text-xs text-muted-foreground">
                  {session.LoginDate
                    ? `Logged in ${new Date(session.LoginDate).toLocaleString()}`
                    : ""}
                </div>
              </div>
            </div>

            <Button
              onClick={() => handleRevoke(session)}
              variant={session.isCurrent ? "outline" : "destructive"}
              size="sm"
              disabled={revokingToken === session.AccessToken}
              className="gap-2 shrink-0"
            >
              {revokingToken === session.AccessToken ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogOut className="h-4 w-4" />
              )}
              {session.isCurrent ? "Sign out" : "Revoke"}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
