import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { deviceId, parseRegistration } from "../src/lib/push/devices.ts";
import { isUnregistered } from "../src/lib/push/apns.ts";
import { isFcmUnregistered } from "../src/lib/push/fcm.ts";
import {
  coveredPlaces,
  isCurrent,
  parseWarningTime,
  validityText,
  warningKey,
  warningMessage,
} from "../src/lib/push/warning-push.ts";
import type { WeatherAlarmPolygon } from "../src/lib/weather/types.ts";

const alarm: WeatherAlarmPolygon = {
  id: "28369",
  warningNo: "1",
  level: "orange",
  intensityLv: "",
  intensityEn: "",
  regionsLv: "",
  regionsEn: "",
  phenomenonLv: "Apledojums",
  phenomenonEn: "Glazed ice",
  timeFrom: "2026-12-01T19:00:00",
  timeTill: "2026-12-02T12:00:00",
  textLv: "Rīgā gaidāms apledojums.",
  textEn: "In Riga glazed ice is expected.",
  risksLv: "",
  risksEn: "",
  municipalityNamesLv: [],
  municipalityNamesEn: [],
  // A square around Rīga, [lat, lon].
  rings: [[[56.8, 23.9], [56.8, 24.4], [57.1, 24.4], [57.1, 23.9]]],
};

describe("warning push", () => {
  it("keys warnings by id and level, like the app", () => {
    assert.equal(warningKey(alarm), "28369:orange");
  });

  it("reads LVĢMC local times as Latvian time across DST", () => {
    assert.equal(parseWarningTime("2026-12-01T19:00:00")?.toISOString(), "2026-12-01T17:00:00.000Z");
    assert.equal(parseWarningTime("2026-07-01 19:00")?.toISOString(), "2026-07-01T16:00:00.000Z");
    assert.equal(parseWarningTime("2026-12-01T19:00:00Z")?.toISOString(), "2026-12-01T19:00:00.000Z");
    assert.equal(parseWarningTime("nonsense"), null);
  });

  it("formats the validity in Latvian time", () => {
    const text = validityText(alarm, "lv");
    assert.match(text, /01\.12.*19:00.*–.*02\.12.*12:00/);
  });

  it("builds a localized title and body", () => {
    const lv = warningMessage(alarm, "lv", ["Rīga", "Jūrmala"]);
    assert.equal(lv.title, "⚠️ Oranžais · Rīga, Jūrmala");
    assert.ok(lv.body.startsWith("Rīgā gaidāms apledojums.\n"));
    const ru = warningMessage(alarm, "ru", ["Rīga"]);
    assert.equal(ru.title, "⚠️ Оранжевый · Rīga");
    assert.ok(ru.body.startsWith("In Riga glazed ice is expected."));
  });

  it("skips expired and stale warnings", () => {
    assert.equal(isCurrent(alarm, new Date("2026-12-01T20:00:00Z")), true);
    assert.equal(isCurrent(alarm, new Date("2026-12-02T11:00:00Z")), false);
    assert.equal(isCurrent({ ...alarm, isStale: true }, new Date("2026-12-01T20:00:00Z")), false);
  });

  it("finds the watched places inside the warning area", () => {
    const locations = [
      { id: "P269", name: "Rīga", region: "", lat: 56.95, lon: 24.1 },
      { id: "P1", name: "Liepāja", region: "", lat: 56.51, lon: 21.01 },
      { id: "P2", name: "Inside, unwatched", region: "", lat: 56.9, lon: 24.0 },
    ];
    assert.deepEqual(coveredPlaces(alarm, locations, new Set(["P269", "P1"])), ["P269"]);
  });
});

describe("push registration", () => {
  const token = "a".repeat(64);

  it("accepts a valid registration and drops unknown places", () => {
    const parsed = parseRegistration({
      token,
      platform: "ios",
      environment: "sandbox",
      language: "en",
      places: ["P269", "P269", "nope"],
    });
    assert.ok("device" in parsed);
    assert.deepEqual(parsed.device.places, ["P269"]);
    assert.equal(parsed.device.environment, "sandbox");
  });

  it("defaults to production and Latvian", () => {
    const parsed = parseRegistration({ token, platform: "android", places: [] });
    assert.ok("device" in parsed);
    assert.equal(parsed.device.environment, "production");
    assert.equal(parsed.device.language, "lv");
  });

  it("rejects bad input", () => {
    assert.ok("error" in parseRegistration(null));
    assert.ok("error" in parseRegistration({ token: "short", platform: "ios", places: [] }));
    assert.ok("error" in parseRegistration({ token, platform: "web", places: [] }));
    assert.ok("error" in parseRegistration({ token, platform: "ios", language: "de", places: [] }));
    assert.ok("error" in parseRegistration({ token, platform: "ios", places: "P269" }));
  });

  it("hashes tokens to short stable ids", () => {
    assert.equal(deviceId(token), deviceId(token));
    assert.equal(deviceId(token).length, 32);
  });

  it("recognizes tokens APNs has dropped", () => {
    assert.equal(isUnregistered({ deviceId: "x", status: 410 }), true);
    assert.equal(isUnregistered({ deviceId: "x", status: 400, reason: "BadDeviceToken" }), true);
    assert.equal(isUnregistered({ deviceId: "x", status: 429, reason: "TooManyRequests" }), false);
  });

  it("recognizes tokens FCM has dropped", () => {
    assert.equal(isFcmUnregistered({ deviceId: "x", status: 404, reason: "UNREGISTERED" }), true);
    assert.equal(isFcmUnregistered({ deviceId: "x", status: 403, reason: "SENDER_ID_MISMATCH" }), true);
    assert.equal(isFcmUnregistered({ deviceId: "x", status: 429, reason: "QUOTA_EXCEEDED" }), false);
    assert.equal(isFcmUnregistered({ deviceId: "x", status: 400, reason: "INVALID_ARGUMENT" }), false);
  });

});
