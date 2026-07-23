import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AUTH_COOKIE_NAME, getProfileByAccessToken } from "@/lib/loginradius";
import EmailAuthForm from "./EmailAuthForm";

export default async function EmailPasswordAuthPage() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(AUTH_COOKIE_NAME)?.value;

  let hasValidSession = false;
  if (accessToken) {
    try {
      await getProfileByAccessToken(accessToken);
      hasValidSession = true;
    } catch {
      // Invalid or expired session — show the form.
    }
  }

  if (hasValidSession) {
    redirect("/profile");
  }

  return <EmailAuthForm />;
}
