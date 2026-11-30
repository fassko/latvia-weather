import assert from "node:assert/strict";
import { test } from "node:test";
import { preferredLocale } from "../src/lib/locale-cookie.ts";

test("unprefixed URLs follow a supported locale cookie", () => {
  assert.equal(preferredLocale("en"), "en");
  assert.equal(preferredLocale("ru"), "ru");
  assert.equal(preferredLocale("lv"), "lv");
});

test("missing or unsupported cookies fall back to Latvian", () => {
  for (const value of [undefined, null, "", "de", "EN", "en-US"]) {
    assert.equal(preferredLocale(value), "lv", String(value));
  }
});
