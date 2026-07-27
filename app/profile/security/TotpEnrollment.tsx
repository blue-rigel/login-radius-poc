"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, ShieldCheck, ShieldOff } from "lucide-react";
import type { MfaSettings } from "@/lib/loginradius";

export default function TotpEnrollment({
  initialSettings,
}: {
  initialSettings: MfaSettings;
}) {
  const router = useRouter();
  const [settings, setSettings] = useState(initialSettings);
  const [code, setCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const isEnrolled = Boolean(
    settings.IsGoogleAuthenticatorVerified || settings.IsOTPAuthenticatorVerified,
  );

  const handleVerify = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/mfa/totp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ authenticatorCode: code }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data?.message || "Failed to verify code.");
        return;
      }

      setSuccess("Authenticator app linked successfully.");
      setCode("");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = async () => {
    if (!confirm("Remove the authenticator app from your account?")) {
      return;
    }

    setError(null);
    setSuccess(null);
    setIsResetting(true);

    try {
      const response = await fetch("/api/auth/mfa/totp/reset", { method: "POST" });
      const data = await response.json();

      if (!response.ok) {
        setError(data?.message || "Failed to remove authenticator.");
        return;
      }

      setSettings((prev) => ({
        ...prev,
        IsGoogleAuthenticatorVerified: false,
        IsOTPAuthenticatorVerified: false,
      }));
      setSuccess("Authenticator app removed.");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="space-y-4">
      {error && <p className="text-sm text-destructive">{error}</p>}
      {success && <p className="text-sm text-emerald-600">{success}</p>}

      <div className="flex items-center gap-2 rounded-lg border p-4">
        {isEnrolled ? (
          <ShieldCheck className="h-5 w-5 text-emerald-600" />
        ) : (
          <ShieldOff className="h-5 w-5 text-muted-foreground" />
        )}
        <div>
          <div className="font-medium">
            {isEnrolled ? "Authenticator app enabled" : "Authenticator app not set up"}
          </div>
          <div className="text-sm text-muted-foreground">
            {isEnrolled
              ? "TOTP codes from your authenticator app are required."
              : "Scan the QR code below with an authenticator app to enable it."}
          </div>
        </div>
      </div>

      {isEnrolled ? (
        <Button
          onClick={handleReset}
          variant="destructive"
          size="sm"
          disabled={isResetting}
          className="gap-2"
        >
          {isResetting && <Loader2 className="h-4 w-4 animate-spin" />}
          Remove authenticator app
        </Button>
      ) : (
        <div className="space-y-4">
          {settings.QRCode && (
            <div className="flex flex-col items-center gap-2">
              <img
                src={settings.QRCode}
                alt="TOTP enrollment QR code"
                className="h-40 w-40 rounded-md border"
              />
              {settings.ManualEntryCode && (
                <p className="text-xs text-muted-foreground">
                  Manual entry key: <span className="font-mono">{settings.ManualEntryCode}</span>
                </p>
              )}
            </div>
          )}

          <form onSubmit={handleVerify} className="space-y-2">
            <Label htmlFor="totp-code">Enter the 6-digit code from your app</Label>
            <Input
              id="totp-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="123456"
              required
            />
            <Button type="submit" disabled={isSubmitting || code.length === 0} className="gap-2">
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm and enable
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}
