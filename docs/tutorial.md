# Tutorial: OAuth 2.0, OpenID Connect, PKCE, and SSO with Keycloak

This tutorial uses a local Keycloak instance and two tiny browser apps to show how SSO works in practice.

The goal is not just to run Keycloak. The goal is to connect the terms from https://oauth.net/2/ to a real working system.

## 1. Start The Authorization Server

Keycloak is the authorization server.

```bash
docker compose build
docker compose up -d
```

Open:

```text
http://localhost:8080
```

The stack is defined in `docker-compose.yml`:

```yaml
services:
  postgres:
    image: postgres:16
    container_name: keycloaklearn-postgres
    environment:
      POSTGRES_DB: keycloak
      POSTGRES_USER: keycloak
      POSTGRES_PASSWORD: keycloak
    volumes:
      - keycloaklearn-postgres-data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U keycloak -d keycloak"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - keycloaklearn

  keycloak:
    build:
      context: .
      dockerfile: Dockerfile
    image: keycloaklearn-keycloak:26.2.1
    container_name: keycloaklearn-keycloak
    depends_on:
      postgres:
        condition: service_healthy
    environment:
      KC_DB_URL: jdbc:postgresql://postgres:5432/keycloak
      KC_DB_USERNAME: keycloak
      KC_DB_PASSWORD: keycloak
      KC_HTTP_ENABLED: "true"
      KC_HOSTNAME: localhost
      KC_HOSTNAME_STRICT: "false"
      KEYCLOAK_ADMIN: admin
      KEYCLOAK_ADMIN_PASSWORD: admin
    command: ["start", "--optimized", "--import-realm"]
    ports:
      - "8080:8080"
    volumes:
      - ./realms:/opt/keycloak/data/import:ro
    networks:
      - keycloaklearn

networks:
  keycloaklearn:

volumes:
  keycloaklearn-postgres-data:
```

What this compose file does:

- `postgres` runs the Keycloak database.
- `keycloak` builds the local custom Keycloak image from `Dockerfile`.
- `depends_on` waits for Postgres to become healthy before Keycloak starts.
- `8080:8080` exposes Keycloak at `http://localhost:8080`.
- `./realms:/opt/keycloak/data/import:ro` imports the tutorial realm at startup.
- `command: ["start", "--optimized", "--import-realm"]` starts the optimized Keycloak server and imports realm files.

Admin credentials:

```text
admin / admin
```

The imported realm is:

```text
keycloaklearn
```

In OAuth/OIDC terms, the realm is the issuer boundary:

```text
http://localhost:8080/realms/keycloaklearn
```

## 2. Inspect Discovery Metadata

Open the discovery document:

```text
http://localhost:8080/realms/keycloaklearn/.well-known/openid-configuration
```

This is the live version of the OAuth.net topic "Authorization Server Metadata".

Apps use this document to discover:

- authorization endpoint
- token endpoint
- logout endpoint
- userinfo endpoint
- JWKS URI
- supported grant types
- supported scopes

## 3. Start The Two Apps

Run:

```bash
python3 demo/run-demo-apps.py
```

Open:

```text
http://localhost:3011
http://localhost:3012
```

The apps are intentionally small static browser apps. Each uses Authorization Code with PKCE.

## 4. Understand The Clients

The two Keycloak clients are:

```text
sso-app-one
sso-app-two
```

They are public clients because a browser app cannot safely keep a client secret.

Their redirect URIs are:

```text
http://localhost:3011/*
http://localhost:3012/*
```

This maps to OAuth.net's "Client Types - Confidential and Public Applications".

## 5. Login With Authorization Code + PKCE

Open App One and press:

```text
Login with Keycloak
```

The app redirects the browser to Keycloak with parameters like:

```text
client_id=sso-app-one
response_type=code
scope=openid profile email
redirect_uri=http://localhost:3011/callback
code_challenge=...
code_challenge_method=S256
```

The `code_challenge` and `code_challenge_method=S256` values are PKCE.

After login, Keycloak redirects back with:

```text
code=...
state=...
```

The app exchanges the code at the token endpoint using:

```text
grant_type=authorization_code
client_id=sso-app-one
redirect_uri=http://localhost:3011/callback
code=...
code_verifier=...
```

The `code_verifier` proves that the app exchanging the code is the same app that started the flow.

## 6. Observe Tokens

After login, the app displays token information.

Important ID token claims:

```text
iss  -> Keycloak realm issuer
aud  -> client ID that the ID token was issued for
azp  -> authorized party
sub  -> stable user ID
sid  -> Keycloak session ID
preferred_username -> learner
```

For App One, `aud` is:

```text
sso-app-one
```

For App Two, `aud` is:

```text
sso-app-two
```

When SSO is working, both apps have the same `sid` because they share the same Keycloak realm session.

## 7. Test SSO

1. Sign in to App One.
2. Open App Two.
3. Press `Login with Keycloak`.

Keycloak should not ask for the password again. It sees the existing browser session and redirects back to App Two with a new authorization code.

That is SSO.

Each app gets its own tokens, but both tokens are backed by the same Keycloak session.

## 8. Test Logout

Press:

```text
Logout everywhere
```

The app calls:

```text
http://localhost:8080/realms/keycloaklearn/protocol/openid-connect/logout
```

The logout request clears the Keycloak realm session.

The demo also writes a shared localhost logout marker. That marker tells the other open demo app to clear its local token cache.

After logout:

- opening App One stays signed out
- opening App Two stays signed out
- login only starts when `Login with Keycloak` is pressed

## 9. Relate It Back To OAuth.net

| OAuth.net page topic | What you saw locally |
| --- | --- |
| OAuth 2.0 Framework | Keycloak issued authorization codes and access tokens |
| Authorization Code | The browser redirect and code exchange |
| PKCE | `code_challenge_method=S256` and `code_verifier` |
| Client Types | Browser apps configured as public clients |
| Bearer Tokens | Access tokens returned by Keycloak |
| Refresh Tokens | Keycloak can issue refresh tokens for future access |
| Token Management | Keycloak owns token expiry and session state |
| Authorization Server Metadata | The `.well-known/openid-configuration` endpoint |
| OpenID Connect | ID tokens and user identity claims |

## 10. Clean Up

Stop the demo apps with `Ctrl+C`.

Stop Keycloak and Postgres:

```bash
docker compose down
```

Delete the database volume:

```bash
docker compose down -v
```
