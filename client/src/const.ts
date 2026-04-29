export { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";

// Generate the sign-in URL at runtime so the redirect URI reflects the current origin.
export const getGoogleLoginUrl = () => {
  const oauthPortalUrl = import.meta.env.VITE_OAUTH_PORTAL_URL;
  const appId = import.meta.env.VITE_APP_ID;

  // Local development fallback. Real deployments should configure OAuth env vars.
  if (!oauthPortalUrl || !appId) {
    console.warn("[Auth] OAuth not configured. Using local Google sign-in fallback.");
    return "/api/auth/google";
  }

  const redirectUri = `${window.location.origin}/api/oauth/callback`;
  const state = btoa(redirectUri);

  const url = new URL(`${oauthPortalUrl}/app-auth`);
  url.searchParams.set("appId", appId);
  url.searchParams.set("redirectUri", redirectUri);
  url.searchParams.set("state", state);
  url.searchParams.set("type", "signIn");
  url.searchParams.set("provider", "google");

  return url.toString();
};

export const getLoginUrl = getGoogleLoginUrl;
