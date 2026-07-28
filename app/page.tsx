"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Globe, Lock, Mail, Monitor, ShieldCheck, Trash2, Users, Network } from "lucide-react";

function extractGoogleToken(data: unknown): string | null {
  if (typeof data === "string") {
    try {
      const parsed = JSON.parse(data);
      return extractGoogleToken(parsed);
    } catch {
      return data;
    }
  }

  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    if (typeof obj.access_token === "string") return obj.access_token;
    if (typeof obj.Access_Token === "string") return obj.Access_Token;
    if (typeof obj.token === "string") return obj.token;
    if (obj.data && typeof obj.data === "object") {
      return extractGoogleToken((obj.data as Record<string, unknown>).data ?? obj.data);
    }
  }

  return null;
}

export default function Home() {
  const [authError, setAuthError] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    const params = new URLSearchParams(window.location.search);
    return params.get("error");
  });
  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);

  useEffect(() => {
    if (authError) {
      window.history.replaceState(null, "", "/");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setIsGoogleSigningIn(true);

    const popup = window.open(
      "",
      "childWindow",
      "menubar=1,resizable=1,width=450,height=450,scrollbars=1",
    );

    if (!popup) {
      setAuthError("Popup blocked. Please allow popups and try again.");
      setIsGoogleSigningIn(false);
      return;
    }

    try {
      const startResponse = await fetch("/api/auth/google/start");
      const { url } = await startResponse.json();
      popup.location.href = url;

      await new Promise<void>((resolve) => {
        const handleMessage = async (event: MessageEvent) => {
          if (!event.origin.includes("hub.loginradius.com")) return;

          const token = extractGoogleToken(event.data);
          if (!token) return;

          window.clearInterval(closeCheckInterval);
          window.removeEventListener("message", handleMessage);
          popup.close();

          try {
            const response = await fetch("/api/auth/google/callback", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ token }),
            });

            if (!response.ok) {
              const data = await response.json().catch(() => ({}));
              setAuthError(data?.message || "Google sign-in failed.");
              setIsGoogleSigningIn(false);
              resolve();
              return;
            }

            window.location.href = "/profile";
          } catch {
            setAuthError("Network error completing Google sign-in.");
            setIsGoogleSigningIn(false);
            resolve();
          }
        };

        const closeCheckInterval = window.setInterval(() => {
          if (popup.closed) {
            window.clearInterval(closeCheckInterval);
            window.removeEventListener("message", handleMessage);
            setIsGoogleSigningIn(false);
            resolve();
          }
        }, 500);

        window.addEventListener("message", handleMessage);
      });
    } catch {
      setAuthError("Failed to start Google sign-in.");
      setIsGoogleSigningIn(false);
    }
  };

  const clearSiteData = () => {
    if (!confirm("Clear all cookies, local storage, and session storage for this site?")) {
      return;
    }

    localStorage.clear();
    sessionStorage.clear();
    document.cookie.split(";").forEach((cookie) => {
      const name = cookie.split("=")[0].trim();
      if (!name) return;
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/`;
    });

    alert("Site data cleared successfully.");
  };

  return (
    <section className="flex justify-center">
      <Card className="w-full max-w-2xl mt-16">
        <CardHeader className="text-center">
          <h1 className="text-3xl font-bold text-foreground">Login Radius PoC</h1>
          <p className="text-muted-foreground mt-2">
            Available flows/features for testing and demonstration purposes
          </p>
        </CardHeader>

        <CardContent className="space-y-4">
          {authError && (
            <p className="text-sm text-destructive text-center">{authError}</p>
          )}

          <div className="grid gap-4 md:grid-cols-1">
            <Button
              asChild
              variant="outline"
              className="h-14 justify-start gap-3 text-left bg-transparent"
            >
              <Link href="/auth/email">
                <Mail className="h-5 w-5 text-blue-600" />
                <div>
                  <div className="font-medium">Email/Password Registration</div>
                  <div className="text-sm text-muted-foreground">
                    API based auth
                  </div>
                </div>
              </Link>
            </Button>

            <Button
              asChild
              variant="outline"
              className="h-14 justify-start gap-3 text-left bg-transparent"
            >
              <Link href="https://evaluation-poc.hub.loginradius.com/auth" target="_blank">
                <Mail className="h-5 w-5 text-blue-600" />
                <div>
                  <div className="font-medium">Hosted Login Page</div>
                  <div className="text-sm text-muted-foreground">
                    Login Radius hosted login page (allows color and logo changes)
                  </div>
                </div>
              </Link>
            </Button>

            <Button
              variant="outline"
              className="h-14 justify-start gap-3 text-left bg-transparent"
              disabled={isGoogleSigningIn}
              onClick={handleGoogleLogin}
            >
              <Globe className="h-5 w-5 text-red-600" />
              <div>
                <div className="font-medium">Continue with Google</div>
                <div className="text-sm text-muted-foreground">
                  Social sign-in via LoginRadius
                </div>
              </div>
            </Button>

            <Button
              asChild
              variant="outline"
              className="h-14 justify-start gap-3 text-left bg-transparent"
            >
              <Link href="/profile">
                <ShieldCheck className="h-5 w-5 text-purple-600" />
                <div>
                  <div className="font-medium">Profile & Security (MFA)</div>
                  <div className="text-sm text-muted-foreground">
                    View profile, linked accounts, and enroll TOTP
                  </div>
                </div>
              </Link>
            </Button>

            <Button
              disabled
              variant="outline"
              className="h-14 justify-start gap-3 text-left bg-transparent"
            >
              <Lock className="h-5 w-5 text-rose-600" />
              <div>
                <div className="font-medium">Step-up Auth Demo</div>
                <div className="text-sm text-muted-foreground">
                  AAL2-gated route with live assessment panel
                </div>
              </div>
            </Button>

            <Button
              asChild
              variant="outline"
              className="h-14 justify-start gap-3 text-left bg-transparent"
            >
              <Link href="/api/auth/sso/start">
                <Network className="h-5 w-5 text-cyan-600" />
                <div>
                  <div className="font-medium">SSO Demo</div>
                  <div className="text-sm text-muted-foreground">
                    Log in existing session on IDP
                  </div>
                </div>
              </Link>
            </Button>

            <Button
              asChild
              variant="outline"
              className="h-14 justify-start gap-3 text-left bg-transparent"
            >
              <Link href="/sessions">
                <Monitor className="h-5 w-5 text-emerald-600" />
                <div>
                  <div className="font-medium">Manage Sessions</div>
                  <div className="text-sm text-muted-foreground">
                    List active sessions across devices, revoke any of them
                  </div>
                </div>
              </Link>
            </Button>

          </div>
        </CardContent>

        <CardFooter className="justify-center">
          <Button
            onClick={clearSiteData}
            variant="ghost"
            size="sm"
            className="gap-2 text-muted-foreground hover:text-foreground"
          >
            <Trash2 className="h-4 w-4" />
            Clear Site Data
          </Button>
        </CardFooter>
      </Card>
    </section>
  );
}
