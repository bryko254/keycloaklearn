# Keycloak SSO Learning Lab

This tutorial shows how OAuth 2.0, OpenID Connect, PKCE, and SSO work with a real local Keycloak instance.

You will run:

- Keycloak on `http://localhost:8080`
- SSO App One on `http://localhost:3011`
- SSO App Two on `http://localhost:3012`

The two apps are separate OAuth/OIDC clients. They share SSO through the same Keycloak realm session.

## Start Here

Read the full tutorial:

[Tutorial: OAuth 2.0, OpenID Connect, PKCE, and SSO with Keycloak](tutorial.md)

The tutorial includes the full `docker-compose.yml` content and explains what each service, port, volume, and startup command is doing.

Then compare the implementation against OAuth.net concepts:

[OAuth.net to Local Keycloak SSO Crosswalk](oauth-sso-crosswalk.md)

## Quick Commands

```bash
docker compose build
docker compose up -d
python3 demo/run-demo-apps.py
```

Open:

```text
http://localhost:3011
http://localhost:3012
```

Demo credentials:

```text
learner / learner
```

Admin credentials:

```text
admin / admin
```
