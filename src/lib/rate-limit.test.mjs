import assert from "node:assert/strict";
import { test } from "node:test";
import { createRateLimiter, getVisitorIp } from "./rate-limit.ts";

test("blocks a visitor over the limit until the window ends", () => {
  const check = createRateLimiter(2, 60_000);
  assert.equal(check("a", 0), 0);
  assert.equal(check("a", 1_000), 0);
  assert.equal(check("a", 2_000), 58);
  assert.equal(check("a", 60_000), 0);
});

test("counts each visitor separately", () => {
  const check = createRateLimiter(1, 60_000);
  assert.equal(check("a", 0), 0);
  assert.equal(check("b", 0), 0);
  assert.ok(check("a", 0) > 0);
});

test("reads the first forwarded address", () => {
  const request = (headers) => new Request("http://localhost", { headers });
  assert.equal(getVisitorIp(request({ "x-forwarded-for": "1.2.3.4, 5.6.7.8" })), "1.2.3.4");
  assert.equal(getVisitorIp(request({})), "unknown");
});
