const http = require("http");
const crypto = require("crypto");

function createApp({ ttlMs = 24 * 60 * 60 * 1000 } = {}) {
  const orders = [];
  const keys = new Map(); // key -> {payloadHash, status, body, createdAt}
  const send = (res, status, obj, headers = {}) => {
    res.writeHead(status, { "Content-Type": "application/json", ...headers });
    res.end(JSON.stringify(obj));
  };
  return http.createServer((req, res) => {
    if (req.method !== "POST" || req.url !== "/orders")
      return send(res, 404, { error: "Not found" });
    let data = ""; req.on("data", (c) => (data += c));
    req.on("end", () => {
      const key = req.headers["idempotency-key"];
      if (!key) return send(res, 400, { error: "Idempotency-Key header required" });
      let payload;
      try { payload = JSON.parse(data || "{}"); }
      catch { return send(res, 400, { error: "Invalid JSON" }); }
      if (!payload.item) return send(res, 400, { error: "item required" });

      const payloadHash = crypto.createHash("sha256").update(data).digest("hex");
      const existing = keys.get(key);
      if (existing && Date.now() - existing.createdAt < ttlMs) {
        if (existing.payloadHash !== payloadHash)
          return send(res, 409, { error: "Idempotency-Key reused with a different payload" });
        return send(res, existing.status, existing.body, { "Idempotent-Replay": "true" });
      }
      const order = { id: crypto.randomUUID(), item: payload.item,
                      quantity: payload.quantity || 1, status: "created" };
      orders.push(order);
      const body = { order };
      keys.set(key, { payloadHash, status: 201, body, createdAt: Date.now() });
      return send(res, 201, body);
    });
  });
}
module.exports = { createApp };
