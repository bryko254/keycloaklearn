# Publishing To GitHub

This project can be published as a normal GitHub repository.

## Suggested Repository Description

```text
Hands-on Keycloak SSO tutorial showing OAuth 2.0, OpenID Connect, PKCE, and logout across two local browser apps.
```

## Suggested Topics

```text
keycloak
oauth2
openid-connect
oidc
sso
pkce
docker
tutorial
```

## Suggested First Commit Message

```text
Create Keycloak SSO learning lab
```

## Local Git Commands

```bash
git init
git add .
git commit -m "Create Keycloak SSO learning lab"
```

Then create a GitHub repository and add it as `origin`:

```bash
git remote add origin git@github.com:<owner>/<repo>.git
git branch -M main
git push -u origin main
```

Use a private repository if you do not want the demo credentials to be public. The credentials are intentionally simple and local-only for this tutorial.
