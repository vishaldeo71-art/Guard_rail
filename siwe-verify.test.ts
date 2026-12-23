import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "../app/api/auth/verify/route";
import { rateLimit } from "../lib/rate-limit";

describe("POST /api/auth/verify", () => {
  it("rejects malformed payloads", async () => {
    const req = new NextRequest("http://localhost:3000/api/auth/verify", {
      method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "test-malformed" },
      body: JSON.stringify({ message: "", signature: "bad", address: "bad" })
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });
  it("rejects a SIWE message for the wrong domain before session creation", async () => {
    const message = `evil.example wants you to sign in with your Ethereum account:\n0x1111111111111111111111111111111111111111\n\nSign in\n\nURI: https://evil.example\nVersion: 1\nChain ID: 11155111\nNonce: abcdef1234567890\nIssued At: ${new Date().toISOString()}`;
    const req = new NextRequest("http://localhost:3000/api/auth/verify", {
      method: "POST", headers: { "content-type": "application/json", host: "localhost:3000", "x-forwarded-for": "test-domain" },
      body: JSON.stringify({ message, signature: "0x" + "1".repeat(130), address: "0x1111111111111111111111111111111111111111" })
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain("domain");
  });
});

describe("auth rate limiter", () => {
  it("blocks requests beyond the configured limit", () => {
    const key = `test-${Date.now()}`;
    for (let i = 0; i < 8; i++) expect(rateLimit(key, 8, 60000)).toBe(true);
    expect(rateLimit(key, 8, 60000)).toBe(false);
  });
});
