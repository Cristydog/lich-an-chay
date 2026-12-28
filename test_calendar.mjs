import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import {
  buildIcsContent,
  collectVegetarianDays,
  convertSolarToLunar,
  generateIcsFile,
} from "./generate_vegetarian_ics.mjs";

function unfoldIcs(content) {
  return content
    .replace(/\r\n /g, "")
    .split("\r\n")
    .filter(Boolean);
}

function isoDate(d) {
  return d.toISOString().slice(0, 10);
}

test("1. Happy path: đối chiếu Tết & Rằm tháng Giêng (UTC+7) 2026-2027 + DTEND = DTSTART + 1", () => {
  // Tết 2026 (Bính Ngọ): 17/02/2026, Rằm tháng Giêng: 03/03/2026
  const tet2026 = convertSolarToLunar(17, 2, 2026);
  assert.deepEqual(
    [tet2026.lunarDay, tet2026.lunarMonth, tet2026.lunarYear, tet2026.isLeap],
    [1, 1, 2026, false]
  );
  const ram2026 = convertSolarToLunar(3, 3, 2026);
  assert.deepEqual(
    [ram2026.lunarDay, ram2026.lunarMonth, ram2026.lunarYear, ram2026.isLeap],
    [15, 1, 2026, false]
  );

  // Tết 2027 (Đinh Mùi): 06/02/2027, Rằm tháng Giêng: 20/02/2027
  const tet2027 = convertSolarToLunar(6, 2, 2027);
  assert.deepEqual(
    [tet2027.lunarDay, tet2027.lunarMonth, tet2027.lunarYear, tet2027.isLeap],
    [1, 1, 2027, false]
  );
  const ram2027 = convertSolarToLunar(20, 2, 2027);
  assert.deepEqual(
    [ram2027.lunarDay, ram2027.lunarMonth, ram2027.lunarYear, ram2027.isLeap],
    [15, 1, 2027, false]
  );

  const days = collectVegetarianDays(2026, 2027);
  const byDate = new Map(days.map((d) => [isoDate(d.solarDate), d]));

  assert.equal(byDate.get("2026-02-17")?.kind, "day01");
  assert.equal(byDate.get("2026-03-02")?.kind, "day14");
  assert.equal(byDate.get("2026-03-03")?.kind, "day15");
  assert.equal(byDate.get("2027-02-06")?.kind, "day01");

  const ics = buildIcsContent(days, new Date(Date.UTC(2026, 0, 1)));
  const lines = unfoldIcs(ics);
  const dtstarts = lines
    .filter((l) => l.startsWith("DTSTART;VALUE=DATE:"))
    .map((l) => l.split(":")[1]);
  const dtends = lines
    .filter((l) => l.startsWith("DTEND;VALUE=DATE:"))
    .map((l) => l.split(":")[1]);

  assert.equal(dtstarts.length, days.length);
  for (let i = 0; i < dtstarts.length; i++) {
    const s = new Date(
      Date.UTC(
        Number(dtstarts[i].slice(0, 4)),
        Number(dtstarts[i].slice(4, 6)) - 1,
        Number(dtstarts[i].slice(6, 8))
      )
    );
    const e = new Date(
      Date.UTC(
        Number(dtends[i].slice(0, 4)),
        Number(dtends[i].slice(4, 6)) - 1,
        Number(dtends[i].slice(6, 8))
      )
    );
    assert.equal(e.getTime() - s.getTime(), 86400000);
  }
});

test("2. Edge case — Tháng âm thiếu (29 ngày): ngày trước Mùng 1 là 29 âm, không tạo ngày 30", () => {
  const days = collectVegetarianDays(2026, 2026);
  const shortEves = days.filter((d) => d.kind === "eve_m1" && d.monthLength === 29);
  assert.ok(shortEves.length > 0, "Năm 2026 phải có ít nhất 1 tháng âm thiếu 29 ngày");

  for (const eve of shortEves) {
    assert.equal(eve.lunarDay, 29);
    assert.ok(eve.summary.includes("29/"));
    assert.ok(!eve.summary.includes("30/"));
    const nxt = new Date(eve.solarDate.getTime() + 86400000);
    const nxtLunar = convertSolarToLunar(
      nxt.getUTCDate(),
      nxt.getUTCMonth() + 1,
      nxt.getUTCFullYear()
    );
    assert.equal(nxtLunar.lunarDay, 1);
  }
});

test("3. Edge case — Tháng âm đủ (30 ngày): ngày trước Mùng 1 là 30 âm", () => {
  const days = collectVegetarianDays(2026, 2026);
  const fullEves = days.filter((d) => d.kind === "eve_m1" && d.monthLength === 30);
  assert.ok(fullEves.length > 0, "Năm 2026 phải có ít nhất 1 tháng âm đủ 30 ngày");

  for (const eve of fullEves) {
    assert.equal(eve.lunarDay, 30);
    assert.ok(eve.summary.includes("30/"));
    const nxt = new Date(eve.solarDate.getTime() + 86400000);
    const nxtLunar = convertSolarToLunar(
      nxt.getUTCDate(),
      nxt.getUTCMonth() + 1,
      nxt.getUTCFullYear()
    );
    assert.equal(nxtLunar.lunarDay, 1);
  }
});

test("4. Edge case — Năm nhuận (2025 nhuận tháng 6, 2028 nhuận tháng 5): đủ 4 ngày & nhãn (Nhuận)", () => {
  for (const [year, leapMonth] of [
    [2025, 6],
    [2028, 5],
  ]) {
    const days = collectVegetarianDays(year, year);
    const leapDays = days.filter((d) => d.isLeap && d.lunarMonth === leapMonth);
    assert.equal(
      leapDays.length,
      4,
      `Tháng ${leapMonth} nhuận năm ${year} phải có đúng 4 ngày ăn chay`
    );
    const kinds = new Set(leapDays.map((d) => d.kind));
    assert.deepEqual(kinds, new Set(["day01", "day14", "day15", "eve_m1"]));
    for (const d of leapDays) {
      assert.ok(d.summary.includes("(Nhuận)"));
    }
  }
});

test("5. Failure mode & RFC 5545: validate lỗi tham số, UID duy nhất, idempotent, CRLF, <=75 bytes, 2 VALARM", () => {
  assert.throws(() => collectVegetarianDays(2030, 2025), RangeError);
  assert.throws(() => collectVegetarianDays(1800, 1805), RangeError);

  const fixedStamp = new Date(Date.UTC(2026, 0, 1, 0, 0, 0));
  const days1 = collectVegetarianDays(2026, 2028);
  const days2 = collectVegetarianDays(2026, 2028);
  const ics1 = buildIcsContent(days1, fixedStamp);
  const ics2 = buildIcsContent(days2, fixedStamp);

  // Idempotent
  assert.equal(ics1, ics2);

  // CRLF tuyệt đối
  assert.ok(ics1.endsWith("\r\n"));
  assert.equal(/(?<!\r)\n/.test(ics1), false);

  // Mỗi dòng vật lý <= 75 bytes UTF-8
  for (const rawLine of ics1.split("\r\n").slice(0, -1)) {
    assert.ok(
      Buffer.byteLength(rawLine, "utf8") <= 75,
      `Dòng vượt quá 75 bytes UTF-8: ${rawLine}`
    );
  }

  // UID duy nhất & đúng số lượng
  const lines = unfoldIcs(ics1);
  const uids = lines
    .filter((l) => l.startsWith("UID:"))
    .map((l) => l.slice(4));
  assert.equal(uids.length, new Set(uids).size);
  assert.equal(uids.length, days1.length);

  // Mỗi VEVENT có đủ 2 VALARM
  const blocks = ics1.split("BEGIN:VEVENT").slice(1);
  assert.equal(blocks.length, days1.length);
  for (const block of blocks) {
    assert.equal((block.match(/BEGIN:VALARM/g) || []).length, 2);
    assert.ok(block.includes("TRIGGER:-PT5H"));
    assert.ok(block.includes("TRIGGER:PT7H"));
  }

  // Ghi file ra đĩa
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "lichanchay-"));
  const out = path.join(tmpDir, "test.ics");
  const count = generateIcsFile(2026, 2026, out);
  assert.equal(count, collectVegetarianDays(2026, 2026).length);
  assert.ok(fs.existsSync(out));
  assert.ok(fs.statSync(out).size > 0);
  fs.rmSync(tmpDir, { recursive: true, force: true });
});
