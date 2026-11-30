import assert from "node:assert/strict";
import { test } from "node:test";
import { shouldRewriteUnprefixedToNotFound } from "../src/lib/unprefixed-not-found.ts";

test("unknown unprefixed paths are rewritten to the localized 404", () => {
  for (const path of ["/ronda", "/ronda/", "/foo/bar", "/xx", "/appsx", "/mapping"]) {
    assert.equal(shouldRewriteUnprefixedToNotFound(path), true, path);
  }
});

test("locale paths, the root and redirected page paths are left alone", () => {
  for (const path of [
    "/",
    "/lv",
    "/en/nope",
    "/ru/map",
    "/apps",
    "/map",
    "/about/",
    "/privacy",
    "/terms",
    "/punkts",
    "/punkts/liepaja",
  ]) {
    assert.equal(shouldRewriteUnprefixedToNotFound(path), false, path);
  }
});
