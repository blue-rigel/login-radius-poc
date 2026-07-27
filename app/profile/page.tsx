import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { ShieldCheck } from "lucide-react";
import { AUTH_COOKIE_NAME, getProfileByAccessToken } from "@/lib/loginradius";

export default async function ProfilePage() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(AUTH_COOKIE_NAME)?.value;

  if (!accessToken) {
    redirect("/auth/email");
  }

  let profile;
  try {
    profile = await getProfileByAccessToken(accessToken);
  } catch {
    redirect("/auth/email");
  }

  const emails = (profile?.Email ?? []) as Array<{ Type?: string; Value: string }>;
  const linkedProviders = (profile?.ProfileSocial ?? []) as Array<{
    Provider: string;
    ProviderId?: string;
  }>;

  return (
    <section className="flex justify-center">
      <Card className="w-full max-w-md mt-16">
        <CardHeader>
          <h1 className="text-2xl font-bold text-foreground">Profile</h1>
          <p className="text-muted-foreground text-sm">
            Signed in via LoginRadius
          </p>
        </CardHeader>

        <CardContent className="space-y-3">
          <div>
            <div className="text-sm text-muted-foreground">Email addresses</div>
            {emails.length > 0 ? (
              <ul className="space-y-1">
                {emails.map((email) => (
                  <li key={email.Value} className="font-medium flex items-center gap-2">
                    {email.Value}
                    {email.Type && (
                      <span className="text-xs rounded-full bg-muted px-2 py-0.5 text-muted-foreground">
                        {email.Type}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="font-medium">—</div>
            )}
          </div>
          <div>
            <div className="text-sm text-muted-foreground">Username</div>
            <div className="font-medium">{profile?.UserName ?? "—"}</div>
          </div>
          <div>
            <div className="text-sm text-muted-foreground">Name</div>
            <div className="font-medium">
              {[profile?.FirstName, profile?.LastName].filter(Boolean).join(" ") || "—"}
            </div>
          </div>
          <div>
            <div className="text-sm text-muted-foreground">UID</div>
            <div className="font-mono text-xs break-all">{profile?.Uid ?? "—"}</div>
          </div>
          <div>
            <div className="text-sm text-muted-foreground">Linked social accounts</div>
            {linkedProviders.length > 0 ? (
              <ul className="space-y-1">
                {linkedProviders.map((linked) => (
                  <li key={`${linked.Provider}-${linked.ProviderId}`} className="font-medium capitalize">
                    {linked.Provider}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="font-medium text-muted-foreground">None</div>
            )}
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-3 pt-6">
          <Link
            href="/profile/security"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ShieldCheck className="h-4 w-4" />
            Security settings (MFA)
          </Link>
          <form action="/api/auth/logout" method="POST">
            <Button type="submit" variant="outline">
              Log out
            </Button>
          </form>
        </CardFooter>
      </Card>
    </section>
  );
}
