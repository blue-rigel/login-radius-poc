import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import { AUTH_COOKIE_NAME, getActiveSessions } from "@/lib/loginradius";
import SessionsList from "./SessionsList";

export default async function SessionsPage() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(AUTH_COOKIE_NAME)?.value;

  if (!accessToken) {
    redirect("/auth/email");
  }

  let sessions: Array<
    Awaited<ReturnType<typeof getActiveSessions>>[number] & { isCurrent: boolean }
  > = [];
  let sessionsError: string | null = null;
  try {
    const activeSessions = await getActiveSessions(accessToken);
    sessions = activeSessions.map((session) => ({
      ...session,
      isCurrent: session.AccessToken === accessToken,
    }));
  } catch (error) {
    sessionsError =
      error instanceof Error ? error.message : "Failed to load active sessions.";
  }

  return (
    <section className="flex justify-center">
      <Card className="w-full max-w-2xl mt-16">
        <CardHeader>
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground w-fit"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Link>
          <h1 className="text-2xl font-bold text-foreground mt-2">
            Manage Sessions
          </h1>
          <p className="text-muted-foreground text-sm">
            List active sessions across devices, revoke any of them
          </p>
        </CardHeader>

        <CardContent>
          {sessionsError && (
            <p className="text-sm text-destructive mb-4">
              Couldn&apos;t load active sessions: {sessionsError}
            </p>
          )}
          <SessionsList sessions={sessions} />
        </CardContent>
      </Card>
    </section>
  );
}
