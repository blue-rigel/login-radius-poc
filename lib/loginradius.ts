const AUTH_API_HOST = "https://api.loginradius.com";

export const AUTH_COOKIE_NAME = "lr_access_token";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function getLoginRadiusApiKey(): string {
  return requireEnv("NEXT_LOGIN_RADIUS_API_KEY");
}

export function getLoginRadiusApiSecret(): string {
  return requireEnv("NEXT_LOGIN_RADIUS_API_SECRET");
}

const HOSTED_PAGE_HOST = "https://evaluation-poc.hub.loginradius.com";

export function buildSocialLoginUrl(provider: string, callbackUrl: string): string {
  const apiKey = getLoginRadiusApiKey();
  const url = new URL(`${HOSTED_PAGE_HOST}/RequestHandlor.aspx`);
  url.searchParams.set("apikey", apiKey);
  url.searchParams.set("provider", provider);
  url.searchParams.set("callback", callbackUrl);
  url.searchParams.set("is_access_token", "true");
  return url.toString();
}

export async function getSott(): Promise<string> {
  const apiKey = getLoginRadiusApiKey();
  const apiSecret = getLoginRadiusApiSecret();

  const url = `${AUTH_API_HOST}/identity/v2/manage/account/sott?apikey=${encodeURIComponent(
    apiKey,
  )}&apisecret=${encodeURIComponent(apiSecret)}`;

  const response = await fetch(url, { method: "GET" });
  const data = await response.json();

  if (!response.ok || !data?.Sott) {
    throw new Error(data?.Description || "Failed to retrieve SOTT token");
  }

  return data.Sott as string;
}

export async function loginRadiusRequest(
  path: string,
  init: RequestInit & { query?: Record<string, string> } = {},
) {
  const apiKey = getLoginRadiusApiKey();
  const { query, ...requestInit } = init;

  const url = new URL(`${AUTH_API_HOST}${path}`);
  url.searchParams.set("apikey", apiKey);
  for (const [key, value] of Object.entries(query ?? {})) {
    url.searchParams.set(key, value);
  }

  const response = await fetch(url.toString(), {
    ...requestInit,
    headers: {
      "Content-Type": "application/json",
      ...requestInit.headers,
    },
  });

  const data = await response.json();
  return { ok: response.ok, status: response.status, data };
}

export async function getProfileByAccessToken(accessToken: string) {
  const apiKey = getLoginRadiusApiKey();
  const url = `${AUTH_API_HOST}/identity/v2/auth/account?apikey=${encodeURIComponent(
    apiKey,
  )}`;

  const response = await fetch(url, {
    method: "GET",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.Description || "Failed to load profile");
  }

  return data;
}

export type ActiveSession = {
  AccessToken: string;
  Browser: string;
  Device: string;
  Os: string;
  DeviceType: string;
  City: string;
  Country: string;
  Ip: string;
  LoginDate: string;
};

export async function getActiveSessions(
  accessToken: string,
): Promise<ActiveSession[]> {
  const apiKey = getLoginRadiusApiKey();
  const apiSecret = getLoginRadiusApiSecret();

  const url = `${AUTH_API_HOST}/api/v2/access_token/activesession?key=${encodeURIComponent(
    apiKey,
  )}&secret=${encodeURIComponent(apiSecret)}&token=${encodeURIComponent(accessToken)}`;

  const response = await fetch(url, { method: "GET" });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.Description || "Failed to load active sessions");
  }

  return (data?.data as ActiveSession[]) ?? [];
}

export async function invalidateAccessToken(accessToken: string) {
  const apiKey = getLoginRadiusApiKey();
  const url = `${AUTH_API_HOST}/identity/v2/auth/access_token/invalidate?apikey=${encodeURIComponent(
    apiKey,
  )}&access_token=${encodeURIComponent(accessToken)}`;

  const response = await fetch(url, { method: "GET" });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.Description || "Failed to revoke session");
  }

  return data;
}
