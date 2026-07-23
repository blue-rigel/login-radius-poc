import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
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

  const primaryEmail = profile?.Email?.[0]?.Value as string | undefined;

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
            <div className="text-sm text-muted-foreground">Email</div>
            <div className="font-medium">{primaryEmail ?? "—"}</div>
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
        </CardContent>

        <CardFooter className="justify-center pt-6">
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
