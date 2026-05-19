# OAuth.net to Local Keycloak SSO Crosswalk

This project runs a local OAuth 2.0 and OpenID Connect provider:

```text
http://localhost:8080/realms/keycloaklearn
```

OAuth.net explains the standards. Keycloak is the local implementation we are running.

## Cross Relation

| OAuth.net topic | In this Keycloak instance | Meaning for SSO |
| --- | --- | --- |
| OAuth 2.0 Framework | Realm `keycloaklearn` | The authorization server boundary for users, apps, sessions, and tokens. |
| Client Types | Clients `keycloaklearn-app`, `sso-app-one`, `sso-app-two` | Each application that uses SSO is registered as a Keycloak client. |
| Authorization Code | `standardFlowEnabled=true` | Browser users log in at Keycloak, then Keycloak redirects back to the app with a code. |
| PKCE | `pkce.code.challenge.method=S256` | Public browser/mobile apps can use the auth code flow without storing a client secret. |
| Access Tokens | Token endpoint issues access tokens | APIs use these bearer tokens to authorize requests. |
| Refresh Tokens | Token endpoint can issue refresh tokens | Apps can renew access without asking the user to log in again. |
| Bearer Tokens | Keycloak access tokens are sent as `Authorization: Bearer ...` | Resource servers trust the token after validating issuer, signature, audience, and expiry. |
| Authorization Server Metadata | `/.well-known/openid-configuration` | Apps discover the auth, token, JWKS, userinfo, logout, and introspection endpoints. |
| OpenID Connect | Keycloak's OIDC protocol endpoints | Adds login identity and ID tokens on top of OAuth 2.0. |

## Local Endpoints

```text
Issuer:
http://localhost:8080/realms/keycloaklearn

OIDC discovery:
http://localhost:8080/realms/keycloaklearn/.well-known/openid-configuration

Authorization endpoint:
http://localhost:8080/realms/keycloaklearn/protocol/openid-connect/auth

Token endpoint:
http://localhost:8080/realms/keycloaklearn/protocol/openid-connect/token

UserInfo endpoint:
http://localhost:8080/realms/keycloaklearn/protocol/openid-connect/userinfo

Logout endpoint:
http://localhost:8080/realms/keycloaklearn/protocol/openid-connect/logout
```

## SSO Demo Model

```text
User: learner / learner

App 1 client:
sso-app-one
redirect URI: http://localhost:3011/*
demo URL: http://localhost:3011

App 2 client:
sso-app-two
redirect URI: http://localhost:3012/*
demo URL: http://localhost:3012
```

The important SSO behavior:

1. User opens App 1.
2. App 1 redirects to Keycloak using the Authorization Code flow.
3. User signs in once at Keycloak.
4. Keycloak creates a realm browser session.
5. User opens App 2.
6. User presses `Login with Keycloak` in App 2.
7. Keycloak sees the existing session and redirects back without asking for the password again.

That shared Keycloak realm session is the SSO part.

In the local demo, both apps receive separate ID tokens. The `aud` and `azp` claims differ by client, but the `sid` claim stays the same when Keycloak reuses the same SSO session.

Pressing `Logout everywhere` in either app calls the Keycloak logout endpoint. The demo also writes a shared localhost logout marker so the other open app clears its local token cache.

## Manual Authorization URLs

These URLs start the login flow. The redirect target apps are placeholders, so the browser may show a connection error after Keycloak redirects unless an app is listening on those ports.

```text
http://localhost:8080/realms/keycloaklearn/protocol/openid-connect/auth?client_id=sso-app-one&redirect_uri=http%3A%2F%2Flocalhost%3A3011%2Fcallback&response_type=code&scope=openid%20profile%20email

http://localhost:8080/realms/keycloaklearn/protocol/openid-connect/auth?client_id=sso-app-two&redirect_uri=http%3A%2F%2Flocalhost%3A3012%2Fcallback&response_type=code&scope=openid%20profile%20email
```
