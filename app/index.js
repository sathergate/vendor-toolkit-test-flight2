import http from "node:http";
import { createGatehouse } from "gatehouse";
import { createShutterbox } from "shutterbox";
import { createFlagpost } from "flagpost";
import { createFloodgate } from "ratelimit-next";
import { createNotifier } from "notifykit";
import { createCroncall } from "croncall";
import { createVaultbox } from "vaultbox";
import { createSifter } from "searchcraft";

export function createAppServer() {
  const gatehouse = createGatehouse({
    roles: {
      user: { permissions: ["search"] },
      admin: { inherits: ["user"], permissions: ["notify", "secrets", "image"] },
    },
  });

  const flags = createFlagpost({
    flags: {
      imageEffectsV2: {
        defaultValue: false,
        rules: [{ percentage: 50, value: true }],
      },
    },
  });

  const limiter = createFloodgate({
    rules: {
      api: { limit: 5, windowMs: 60_000 },
    },
  });

  const notifier = createNotifier({
    transports: {
      email: ({ to, message }) => ({ channel: "email", to, delivered: true, message }),
      sms: ({ to, message }) => ({ channel: "sms", to, delivered: true, message }),
      push: ({ to, message }) => ({ channel: "push", to, delivered: true, message }),
    },
  });

  const vault = createVaultbox({ secret: "demo-secret" });
  const shutterbox = createShutterbox();
  const search = createSifter({
    schema: { title: { weight: 2 }, body: true },
    documents: [
      { id: 1, title: "Node integration quickstart", body: "Use lightweight service and local libs." },
      { id: 2, title: "Security primitives", body: "Encrypt secrets and enforce RBAC checks." },
    ],
  });

  const cron = createCroncall();
  let cronRuns = 0;
  cron.register({
    name: "heartbeat",
    everyMs: 30_000,
    task: async () => {
      cronRuns += 1;
    },
  });

  function readRole(req) {
    return req.headers["x-role"] === "admin" ? "admin" : "user";
  }

  return http.createServer(async (req, res) => {
    const rate = limiter.check({
      rule: "api",
      key: req.socket.remoteAddress ?? "unknown",
    });

    if (!rate.allowed) {
      res.writeHead(429, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "rate_limited" }));
      return;
    }

    await cron.tick();
    const role = readRole(req);

    if (req.url?.startsWith("/search")) {
      const q = new URL(req.url, "http://localhost").searchParams.get("q") ?? "node";
      const results = search.search(q).map((item) => ({ id: item.doc.id, score: item.score }));
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({
        canSearch: gatehouse.can({ role, permission: "search" }),
        results,
        cronRuns,
      }));
      return;
    }

    if (req.url?.startsWith("/secret")) {
      if (!gatehouse.can({ role, permission: "secrets" })) {
        res.writeHead(403).end();
        return;
      }

      const payload = vault.encrypt("internal-api-key");
      const roundTrip = vault.decrypt(payload);
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ payload, roundTrip }));
      return;
    }

    if (req.url?.startsWith("/image")) {
      if (!gatehouse.can({ role, permission: "image" })) {
        res.writeHead(403).end();
        return;
      }

      const enabled = flags.evaluate("imageEffectsV2", { userId: req.headers["x-user-id"] ?? "anon" });
      const transformed = shutterbox.process({ pixels: [0, 64, 128, 255], operation: enabled ? "invert" : "threshold" });
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ enabled, transformed }));
      return;
    }

    if (req.url?.startsWith("/notify")) {
      if (!gatehouse.can({ role, permission: "notify" })) {
        res.writeHead(403).end();
        return;
      }

      const result = await notifier.send({
        channel: "email",
        to: "ops@example.com",
        message: "Toolkit integration health OK",
      });
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify(result));
      return;
    }

    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({
      service: "toolkit-demo",
      endpoints: ["/search?q=node", "/secret", "/image", "/notify"],
    }));
  });
}

export function startServer(port = process.env.PORT ?? 3000) {
  const server = createAppServer();
  server.listen(port, () => {
    console.log(`toolkit-demo listening on :${port}`);
  });
  return server;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  startServer();
}
