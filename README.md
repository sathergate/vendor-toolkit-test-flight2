# Toolkit Demo (Node.js)

Minimal Node.js HTTP service that wires together the requested toolkit packages with no third-party runtime dependencies.

## Included packages

- `gatehouse`
- `shutterbox`
- `flagpost`
- `ratelimit-next`
- `notifykit`
- `croncall`
- `vaultbox`
- `searchcraft`

## Run

```bash
npm install
npm start
```

Service endpoints:

- `GET /search?q=...` (search + RBAC visibility + cron tick side effect)
- `GET /secret` (admin only; vaultbox encrypt/decrypt)
- `GET /image` (admin only; feature-flag controlled shutterbox transform)
- `GET /notify` (admin only; notify transport)

## Test

```bash
npm test
```
