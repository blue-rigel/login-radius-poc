"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Globe, Lock, Mail, Monitor, ShieldCheck, Trash2, Users, Network } from "lucide-react";

export default function Home() {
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
              disabled
              variant="outline"
              className="h-14 justify-start gap-3 text-left bg-transparent"
            >
              <Globe className="h-5 w-5 text-red-600" />
              <div>
                <div className="font-medium">Continue with Google</div>
                <div className="text-sm text-muted-foreground">
                  Social sign-in
                </div>
              </div>
            </Button>

            <Button
              disabled
              variant="outline"
              className="h-14 justify-start gap-3 text-left bg-transparent"
            >
              <ShieldCheck className="h-5 w-5 text-purple-600" />
              <div>
                <div className="font-medium">Account Settings (MFA)</div>
                <div className="text-sm text-muted-foreground">
                  Enroll TOTP and Passkey/WebAuthn, manage profile
                </div>
              </div>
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
              disabled
              variant="outline"
              className="h-14 justify-start gap-3 text-left bg-transparent"
            >
              <Network className="h-5 w-5 text-cyan-600" />
              <div>
                <div className="font-medium">SSO Demo (App A / App B)</div>
                <div className="text-sm text-muted-foreground">
                  Log in once, both apps share the same session cookie
                </div>
              </div>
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
