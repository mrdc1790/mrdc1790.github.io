import test from "node:test";
import assert from "node:assert/strict";
import { attendanceView, importAttendance, parseCsv } from "../lib/artist-attendance.mjs";

test("reads quoted Sheets cells, escaped quotes, and line breaks", () => {
  assert.deepEqual(parseCsv('\uFEFFA,B\r\n"Alpha, Inc.","One ""quote""\r\nTwo"\r\n'), [
    ["A", "B"], ["Alpha, Inc.", 'One "quote"\r\nTwo'],
  ]);
  assert.throws(() => parseCsv('A,B\n"broken'), /incomplete/);
});

test("keeps same-day sets, splits B2Bs, and resolves artist aliases", () => {
  const data = importAttendance(
    "Artist Name,TOTAL,Genre\nAlpha,9,Dub\nBeta,8,House\nGamma,,House",
    "Date,Artist(s),Event,Source set URL\n2025-02-03,Alpha,First,https://example.com\n2/3/2025,Alpha b2b Bee b2b Alpha,Second,javascript:alert(1)\n2026-07-04,Bee,Third,\n2026-02-29,Beta,Invalid,\n",
    "Logged as,Count as\nBee,Beta",
  );
  const result = attendanceView(data, {year: "2025"});
  assert.equal(result.totalSets, 2);
  assert.equal(result.uniqueArtists, 2);
  assert.equal(result.rankedSeen, 2);
  assert.deepEqual(result.rows.map((artist) => artist.sets.length), [2, 1, 0]);
  assert.equal(result.rows[0].sets[1].url, null);
  assert.equal(data.unscored, 1);
  assert.equal(data.skippedSets, 1);
  assert.deepEqual(attendanceView(data, {year: "2026", attendance: "seen"}).rows.map(({name}) => name), ["Beta"]);
  assert.deepEqual(attendanceView(data, {search: "house", minimum: 7}).rows.map(({name}) => name), ["Beta"]);
  assert.throws(() => importAttendance("Artist,Total\nAlpha,7\nAl-pha,8", "Date,Artist\n"), /same artist key/);
});
