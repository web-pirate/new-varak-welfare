import { test } from "node:test";
import assert from "node:assert/strict";
import { hmacSha256, safeEqual } from "./signature.ts";
import { verifyTurnstile } from "./turnstile.ts";

test("signature matches only for the right secret and payload; length mismatch is safe", () => {
  const sig = hmacSha256("secret", "order|pay");
  assert.ok(safeEqual(sig, hmacSha256("secret", "order|pay")));
  assert.equal(safeEqual(sig, hmacSha256("other", "order|pay")), false);
  assert.equal(safeEqual(sig, "short"), false);
});

test("turnstile: needs a token and a matching action, fails closed on errors", async () => {
  process.env.TURNSTILE_SECRET_KEY = "s";
  const real = globalThis.fetch;
  try {
    globalThis.fetch = async () => ({ json: async () => ({ success: true, action: "donate" }) });
    assert.equal(await verifyTurnstile("tok", "donate", "1.2.3.4"), true);
    assert.equal(await verifyTurnstile("tok", "signup", "1.2.3.4"), false);
    assert.equal(await verifyTurnstile("", "donate", "1.2.3.4"), false);
    globalThis.fetch = async () => { throw new Error("down"); };
    assert.equal(await verifyTurnstile("tok", "donate", "1.2.3.4"), false);
  } finally {
    globalThis.fetch = real;
    delete process.env.TURNSTILE_SECRET_KEY;
  }
});

import { toNotes, fromNotes } from "./donation-notes.ts";

test("donation notes round-trip and reject a charge that does not match", () => {
  const notes = toNotes({ campaignId: "c1", campaignTitle: "T", amount: 500, tipAmount: 50, isAnonymous: true, donorName: "Asha", donorCity: "Pune" });
  const d = fromNotes(notes, 55000);
  assert.equal(d.campaignId, "c1");
  assert.equal(d.isAnonymous, true);
  assert.equal(d.donorName, "Asha");
  assert.equal(d.donorCity, "Pune");
  assert.throws(() => fromNotes(notes, 50000), /does not match/);
  assert.throws(() => fromNotes({}, 100), /no donation details/);
});
