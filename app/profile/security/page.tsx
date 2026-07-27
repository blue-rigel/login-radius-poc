import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import { AUTH_COOKIE_NAME, getMfaSettings } from "@/lib/loginradius";
import TotpEnrollment from "./TotpEnrollment";

export default async function SecurityPage() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(AUTH_COOKIE_NAME)?.value;

  if (!accessToken) {
    redirect("/auth/email");
  }

  let mfaSettings;
  let mfaError: string | null = null;
  try {
    mfaSettings = await getMfaSettings(accessToken);
  } catch (error) {
    mfaError = error instanceof Error ? error.message : "Failed to load MFA settings.";
  }

  return (
    <section className="flex justify-center">
      <Card className="w-full max-w-md mt-16">
        <CardHeader>
          <Link
            href="/profile"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground w-fit"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to profile
          </Link>
          <h1 className="text-2xl font-bold text-foreground mt-2">
            Security settings
          </h1>
          <p className="text-muted-foreground text-sm">
            Manage multi-factor authentication (TOTP authenticator app)
          </p>
        </CardHeader>

        <CardContent>
          {mfaError && (
            <p className="text-sm text-destructive mb-4">{mfaError}</p>
          )}
          {mfaSettings && <TotpEnrollment initialSettings={mfaSettings} />}
        </CardContent>
      </Card>
    </section>
  );
}
