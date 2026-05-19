# Keycloak SSO Learning Lab

This repository is a hands-on tutorial for learning how OAuth 2.0, OpenID Connect, PKCE, and SSO relate to a running Keycloak instance.

It starts a local Keycloak server, imports a learning realm, and runs two small browser apps that share the same Keycloak SSO session.

## What You Will Learn

- How Keycloak acts as an OAuth 2.0 and OpenID Connect authorization server.
- How a realm maps to an issuer.
- How browser apps are represented as Keycloak clients.
- How Authorization Code with PKCE works for public browser clients.
- How SSO works across two different apps.
- How logout clears the shared Keycloak session.
- How the topics on https://oauth.net/2/ map to a real Keycloak setup.

## Architecture

```text
Browser
  |
  |-- http://localhost:3011  SSO App One
  |
  |-- http://localhost:3012  SSO App Two
  |
  |-- http://localhost:8080  Keycloak
                              |
                              |-- realm: keycloaklearn
                              |-- clients: sso-app-one, sso-app-two
                              |-- user: learner / learner
                              |
                              +-- Postgres
```

Both demo apps are separate OAuth/OIDC clients. They do not share app-local storage. The SSO behavior comes from the shared Keycloak browser session.

## Prerequisites

- Docker with Docker Compose v2
- Python 3
- A browser

## Quick Start

Build the custom Keycloak image:

```bash
docker compose build
```

Start Keycloak and Postgres:

```bash
docker compose up -d
```

Start the two demo apps:

```bash
python3 demo/run-demo-apps.py
```

Open App One:

```text
http://localhost:3011
```

## Demo Credentials

Keycloak admin console:

```text
URL: http://localhost:8080
username: admin
password: admin
```

Tutorial user:

```text
realm: keycloaklearn
username: learner
password: learner
```

## Run The SSO Flow

1. Open `http://localhost:3011`.
2. Press `Login with Keycloak`.
3. Sign in with `learner / learner`.
4. App One receives tokens and shows `Signed in`.
5. Open `http://localhost:3012`.
6. Press `Login with Keycloak`.
7. Keycloak reuses the existing session and returns to App Two without asking for the password again.

That is SSO: two apps, one Keycloak realm session.

## Run The Logout Flow

1. While signed in, press `Logout everywhere` in either app.
2. The app calls the Keycloak logout endpoint.
3. Keycloak clears the shared realm session.
4. The app writes a shared localhost logout marker.
5. The other demo app clears its local token cache.
6. Opening either app stays signed out.
7. Login only starts again when `Login with Keycloak` is pressed.

## Key URLs

Issuer:

```text
http://localhost:8080/realms/keycloaklearn
```

OpenID Connect discovery:

```text
http://localhost:8080/realms/keycloaklearn/.well-known/openid-configuration
```

Authorization endpoint:

```text
http://localhost:8080/realms/keycloaklearn/protocol/openid-connect/auth
```

Token endpoint:

```text
http://localhost:8080/realms/keycloaklearn/protocol/openid-connect/token
```

Logout endpoint:

```text
http://localhost:8080/realms/keycloaklearn/protocol/openid-connect/logout
```

## OAuth.net Crosswalk

The main tutorial mapping is in:

```text
docs/oauth-sso-crosswalk.md
```

The longer lesson walkthrough is in:

```text
docs/tutorial.md
```

Short version:

| OAuth.net topic | Local Keycloak implementation |
| --- | --- |
| OAuth 2.0 Framework | Keycloak realm `keycloaklearn` |
| Authorization Code | Browser redirect login flow |
| PKCE | `code_challenge_method=S256` and `code_verifier` |
| Client Types | Public clients `sso-app-one` and `sso-app-two` |
| Access Tokens | JWT access token returned by Keycloak |
| ID Tokens vs Access Tokens | ID token identifies the user; access token authorizes API access |
| Authorization Server Metadata | `.well-known/openid-configuration` |
| OpenID Connect | Keycloak OIDC endpoints and ID tokens |

## Project Layout

```text
.
|-- Dockerfile
|-- docker-compose.yml
|-- realms/
|   `-- keycloaklearn-realm.json
|-- keycloak-config/
|   |-- sso-app-one.json
|   `-- sso-app-two.json
|-- demo/
|   |-- run-demo-apps.py
|   |-- sso-app-one/
|   `-- sso-app-two/
|-- docs/
|   `-- oauth-sso-crosswalk.md
|-- providers/
`-- themes/
```

## Useful Commands

View Keycloak logs:

```bash
docker compose logs -f keycloak
```

Check containers:

```bash
docker compose ps
```

Stop containers:

```bash
docker compose down
```

Stop and delete the database volume:

```bash
docker compose down -v
```

Check ports:

```bash
ss -ltnp '( sport = :8080 or sport = :3011 or sport = :3012 )'
```

## Troubleshooting

If `3011` or `3012` is already in use, change these files together:

```text
demo/run-demo-apps.py
demo/sso-app-one/index.html
demo/sso-app-two/index.html
keycloak-config/sso-app-one.json
keycloak-config/sso-app-two.json
realms/keycloaklearn-realm.json
docs/oauth-sso-crosswalk.md
```

If the browser shows `Invalid parameter: redirect_uri`, the Keycloak client redirect URI does not match the app URL.

If App Two asks for credentials after App One login, check that both clients are in the same realm, `keycloaklearn`, and that you did not press `Logout everywhere`.

If logout returns an error, check the client's `post.logout.redirect.uris` setting.

## Extending The Lab

Put provider JARs in:

```text
providers/
```

Put custom theme files under:

```text
themes/keycloaklearn/
```

Then rebuild:

```bash
docker compose build
docker compose up -d
```
