const authEndpoint = `${config.issuer}/protocol/openid-connect/auth`;
const tokenEndpoint = `${config.issuer}/protocol/openid-connect/token`;
const logoutEndpoint = `${config.issuer}/protocol/openid-connect/logout`;
const logoutMarkerCookie = "keycloaklearn_demo_logout";

const textEncoder = new TextEncoder();

function base64UrlEncode(bytes) {
  const binary = Array.from(new Uint8Array(bytes), (byte) => String.fromCharCode(byte)).join("");
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function randomString(length = 64) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
}

async function sha256(value) {
  return crypto.subtle.digest("SHA-256", textEncoder.encode(value));
}

function decodeJwt(token) {
  const [, payload] = token.split(".");
  if (!payload) return null;
  const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
  return JSON.parse(atob(normalized));
}

function setText(id, value) {
  document.getElementById(id).textContent = value;
}

function readTokens() {
  const raw = sessionStorage.getItem(config.storageKey);
  return raw ? JSON.parse(raw) : null;
}

function readLogoutMarker() {
  const cookie = document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(`${logoutMarkerCookie}=`));
  return cookie ? Number(cookie.split("=")[1]) : 0;
}

function writeLogoutMarker() {
  document.cookie = `${logoutMarkerCookie}=${Date.now()}; path=/; SameSite=Lax`;
}

function clearLocalSession(nextMessage = "Signed out locally.") {
  sessionStorage.removeItem(config.storageKey);
  sessionStorage.removeItem(config.verifierKey);
  message = nextMessage;
}

function syncLogoutMarker() {
  const tokens = readTokens();
  if (!tokens) return;

  const logoutAt = readLogoutMarker();
  if (logoutAt && logoutAt > (tokens.received_at || 0)) {
    clearLocalSession("Another app cleared the shared Keycloak session.");
    render();
  }
}

let message = "No tokens yet.";

function render() {
  setText("clientId", config.clientId);
  setText("issuer", config.issuer);
  setText("redirectUri", config.redirectUri);

  const tokens = readTokens();
  const status = document.getElementById("status");

  if (!tokens) {
    status.textContent = "Signed out";
    status.classList.add("off");
    setText("user", "No token yet");
    setText("tokens", message);
    return;
  }

  const idClaims = decodeJwt(tokens.id_token);
  status.textContent = "Signed in";
  status.classList.remove("off");
  setText("user", idClaims?.preferred_username || idClaims?.email || idClaims?.sub || "Authenticated");
  setText("tokens", JSON.stringify({
    token_type: tokens.token_type,
    expires_in: tokens.expires_in,
    scope: tokens.scope,
    id_token_claims: idClaims,
    access_token_preview: `${tokens.access_token.slice(0, 80)}...`
  }, null, 2));
}

async function login(extraParams = {}) {
  const codeVerifier = randomString();
  const codeChallenge = base64UrlEncode(await sha256(codeVerifier));
  const state = randomString(24);

  sessionStorage.setItem(config.verifierKey, JSON.stringify({ codeVerifier, state }));

  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: "code",
    scope: "openid profile email",
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    ...extraParams
  });

  location.href = `${authEndpoint}?${params.toString()}`;
}

async function handleCallback() {
  const params = new URLSearchParams(location.search);
  const code = params.get("code");
  const error = params.get("error");
  const errorDescription = params.get("error_description");

  if (error) {
    sessionStorage.removeItem(config.verifierKey);
    message = error === "login_required"
      ? "No existing Keycloak SSO session was found. Use the login button to sign in."
      : `${error}: ${errorDescription || "Authorization request failed."}`;
    history.replaceState({}, document.title, "/");
    return true;
  }

  const state = params.get("state");
  if (!code) return false;

  const saved = JSON.parse(sessionStorage.getItem(config.verifierKey) || "{}");
  if (!saved.codeVerifier || saved.state !== state) {
    throw new Error("OAuth state check failed.");
  }

  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    code,
    code_verifier: saved.codeVerifier
  });

  const response = await fetch(tokenEndpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body
  });

  if (!response.ok) {
    throw new Error(`Token exchange failed: ${response.status} ${await response.text()}`);
  }

  const tokens = await response.json();
  tokens.received_at = Date.now();
  sessionStorage.setItem(config.storageKey, JSON.stringify(tokens));
  sessionStorage.removeItem(config.verifierKey);
  history.replaceState({}, document.title, "/");
  return true;
}

function logoutEverywhere() {
  const tokens = readTokens();
  writeLogoutMarker();
  clearLocalSession("Signing out of the shared Keycloak session...");

  const params = new URLSearchParams({
    client_id: config.clientId,
    post_logout_redirect_uri: `${location.origin}/?logged_out=1`
  });

  if (tokens?.id_token) {
    params.set("id_token_hint", tokens.id_token);
  }

  location.href = `${logoutEndpoint}?${params.toString()}`;
}

document.getElementById("login").addEventListener("click", () => {
  login().catch((error) => alert(error.message));
});
document.getElementById("logout").addEventListener("click", logoutEverywhere);

async function init() {
  if (new URLSearchParams(location.search).has("logged_out")) {
    clearLocalSession("Signed out of the shared Keycloak session.");
    history.replaceState({}, document.title, "/");
  }

  await handleCallback();
  syncLogoutMarker();
  render();
}

init().catch((error) => {
  message = error.stack || error.message;
  render();
});

setInterval(syncLogoutMarker, 1000);
