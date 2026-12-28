#!/usr/bin/env node
/**
 * Tạo file lịch ăn chay (.ics) chuẩn RFC 5545 tương thích Apple Calendar (iOS).
 * Sử dụng thuật toán Âm lịch Việt Nam (Hồ Ngọc Đức, múi giờ UTC+7 / Asia/Ho_Chi_Minh).
 *
 * Quy tắc ăn chay (4 ngày / tháng âm lịch — Tứ trai):
 * - Ngày 14 âm lịch
 * - Ngày 15 âm lịch (Rằm)
 * - Ngày trước Mùng 1 âm lịch (tự động là 29 âm nếu tháng thiếu, 30 âm nếu tháng đủ)
 * - Ngày 01 âm lịch (Mùng 1)
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const VN_TIMEZONE_HOURS = 7.0;
export const MIN_YEAR = 1900;
export const MAX_YEAR = 2100;

// ---------------------------------------------------------------------------
// Thuật toán Âm lịch Việt Nam (Hồ Ngọc Đức — UTC+7)
// ---------------------------------------------------------------------------

export function jdFromDate(dd, mm, yy) {
  const a = Math.floor((14 - mm) / 12);
  const y = yy + 4800 - a;
  const m = mm + 12 * a - 3;
  let jd =
    dd +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045;
  if (jd < 2299161) {
    jd =
      dd +
      Math.floor((153 * m + 2) / 5) +
      365 * y +
      Math.floor(y / 4) -
      32083;
  }
  return jd;
}

function newMoon(k) {
  const T = k / 1236.85;
  const T2 = T * T;
  const T3 = T2 * T;
  const dr = Math.PI / 180.0;
  let Jd1 =
    2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let C1 =
    (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
  C1 -= 0.4068 * Math.sin(Mpr * dr) - 0.0161 * Math.sin(dr * 2 * Mpr);
  C1 -= 0.0004 * Math.sin(dr * 3 * Mpr);
  C1 += 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
  C1 -= 0.0074 * Math.sin(dr * (M - Mpr)) - 0.0004 * Math.sin(dr * (2 * F + M));
  C1 -= 0.0004 * Math.sin(dr * (2 * F - M)) + 0.0006 * Math.sin(dr * (2 * F + Mpr));
  C1 += 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
  let deltat;
  if (T < -11) {
    deltat =
      0.001 +
      0.000839 * T +
      0.0002261 * T2 -
      0.00000845 * T3 -
      0.000000081 * T * T3;
  } else {
    deltat = -0.000278 + 0.000265 * T + 0.000262 * T2;
  }
  return Jd1 + C1 - deltat;
}

export function getNewMoonDay(k, timeZone = VN_TIMEZONE_HOURS) {
  return Math.floor(newMoon(k) + 0.5 + timeZone / 24.0);
}

function sunLongitude(jdn) {
  const T = (jdn - 2451545.0) / 36525.0;
  const T2 = T * T;
  const dr = Math.PI / 180.0;
  const M =
    357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL =
    (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M) +
    (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) +
    0.00029 * Math.sin(dr * 3 * M);
  let L = (L0 + DL) * dr;
  L -= Math.PI * 2.0 * Math.floor(L / (Math.PI * 2.0));
  return L;
}

export function getSunLongitude(dayNumber, timeZone = VN_TIMEZONE_HOURS) {
  return Math.floor(
    (sunLongitude(dayNumber - 0.5 - timeZone / 24.0) / Math.PI) * 6.0
  );
}

export function getLunarMonth11(yy, timeZone = VN_TIMEZONE_HOURS) {
  const off = jdFromDate(31, 12, yy) - 2415021;
  const k = Math.floor(off / 29.530588853);
  let nm = getNewMoonDay(k, timeZone);
  if (getSunLongitude(nm, timeZone) >= 9) {
    nm = getNewMoonDay(k - 1, timeZone);
  }
  return nm;
}

export function getLeapMonthOffset(a11, timeZone = VN_TIMEZONE_HOURS) {
  const k = Math.floor((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  let last = 0;
  let i = 1;
  let arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
  do {
    last = arc;
    i++;
    arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
  } while (arc !== last && i < 14);
  return i - 1;
}

/**
 * Chuyển ngày Dương lịch sang Âm lịch Việt Nam (UTC+7).
 * Trả về: { lunarDay, lunarMonth, lunarYear, isLeap, monthLength }
 */
export function convertSolarToLunar(dd, mm, yy, timeZone = VN_TIMEZONE_HOURS) {
  const dayNumber = jdFromDate(dd, mm, yy);
  const k = Math.floor((dayNumber - 2415021.076998695) / 29.530588853);
  let monthStart = getNewMoonDay(k + 1, timeZone);
  let nextMonthStart = getNewMoonDay(k + 2, timeZone);
  if (monthStart > dayNumber) {
    nextMonthStart = monthStart;
    monthStart = getNewMoonDay(k, timeZone);
  }
  const monthLength = nextMonthStart - monthStart;

  let a11 = getLunarMonth11(yy, timeZone);
  let b11 = a11;
  let lunarYear;
  if (a11 >= monthStart) {
    lunarYear = yy;
    a11 = getLunarMonth11(yy - 1, timeZone);
  } else {
    lunarYear = yy + 1;
    b11 = getLunarMonth11(yy + 1, timeZone);
  }

  const lunarDay = dayNumber - monthStart + 1;
  const diff = Math.floor((monthStart - a11) / 29);
  let isLeap = false;
  let lunarMonth = diff + 11;
  if (b11 - a11 > 365) {
    const leapMonthDiff = getLeapMonthOffset(a11, timeZone);
    if (diff >= leapMonthDiff) {
      lunarMonth = diff + 10;
      if (diff === leapMonthDiff) {
        isLeap = true;
      }
    }
  }
  if (lunarMonth > 12) {
    lunarMonth -= 12;
  }
  if (lunarMonth >= 11 && diff < 4) {
    lunarYear -= 1;
  }

  return { lunarDay, lunarMonth, lunarYear, isLeap, monthLength };
}

// ---------------------------------------------------------------------------
// Nghiệp vụ ngày ăn chay & Sinh file .ics (RFC 5545)
// ---------------------------------------------------------------------------

function pad2(n) {
  return String(n).padStart(2, "0");
}

function formatYmd(d) {
  return `${d.getUTCFullYear()}${pad2(d.getUTCMonth() + 1)}${pad2(d.getUTCDate())}`;
}

function formatDmy(d) {
  return `${pad2(d.getUTCDate())}/${pad2(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
}

function addDaysUtc(d, days) {
  return new Date(d.getTime() + days * 86400000);
}

export function validateYearRange(startYear, endYear) {
  if (!Number.isInteger(startYear) || !Number.isInteger(endYear)) {
    throw new RangeError("startYear và endYear phải là số nguyên.");
  }
  if (startYear < MIN_YEAR || endYear > MAX_YEAR) {
    throw new RangeError(
      `Khoảng năm phải nằm trong ${MIN_YEAR}..${MAX_YEAR}, nhận được ${startYear}..${endYear}.`
    );
  }
  if (startYear > endYear) {
    throw new RangeError(
      `startYear (${startYear}) không được lớn hơn endYear (${endYear}).`
    );
  }
}

export function formatSummary(item) {
  const leapTag = item.isLeap ? " (Nhuận)" : "";
  const mm = pad2(item.lunarMonth);
  if (item.kind === "day14") {
    return `🥬 Ăn chay — 14/${mm} Âm${leapTag}`;
  }
  if (item.kind === "day15") {
    return `🥬 Ăn chay — 15/${mm} Âm (Rằm)${leapTag}`;
  }
  if (item.kind === "eve_m1") {
    return `🥬 Ăn chay — ${pad2(item.lunarDay)}/${mm} Âm (Trước Mùng 1)${leapTag}`;
  }
  return `🥬 Ăn chay — 01/${mm} Âm (Mùng 1)${leapTag}`;
}

export function formatDescription(item) {
  const monthType =
    item.monthLength === 30 ? "tháng đủ 30 ngày" : "tháng thiếu 29 ngày";
  const leapNote = item.isLeap ? ", tháng nhuận" : "";
  const phase =
    item.kind === "day14" || item.kind === "day15"
      ? "Đợt giữa tháng (14 & 15 Âm lịch)"
      : "Đợt đầu tháng (Trước Mùng 1 & Mùng 1 Âm lịch)";
  return [
    `Ngày Dương lịch: ${formatDmy(item.solarDate)}`,
    `Ngày Âm lịch: ${pad2(item.lunarDay)}/${pad2(item.lunarMonth)}/${item.lunarYear} (${monthType}${leapNote})`,
    `Chu kỳ: ${phase}`,
  ].join("\n");
}

export function collectVegetarianDays(startYear, endYear) {
  validateYearRange(startYear, endYear);
  const results = [];
  let cur = new Date(Date.UTC(startYear, 0, 1));
  const end = new Date(Date.UTC(endYear, 11, 31));

  while (cur <= end) {
    const lunar = convertSolarToLunar(
      cur.getUTCDate(),
      cur.getUTCMonth() + 1,
      cur.getUTCFullYear()
    );
    const nxt = addDaysUtc(cur, 1);
    const nxtLunar = convertSolarToLunar(
      nxt.getUTCDate(),
      nxt.getUTCMonth() + 1,
      nxt.getUTCFullYear()
    );

    let kind = null;
    if (lunar.lunarDay === 14) {
      kind = "day14";
    } else if (lunar.lunarDay === 15) {
      kind = "day15";
    } else if (nxtLunar.lunarDay === 1) {
      // Ngày trước Mùng 1 âm lịch = (Mùng 1 âm lịch) - 1 ngày dương lịch
      kind = "eve_m1";
    } else if (lunar.lunarDay === 1) {
      kind = "day01";
    }

    if (kind !== null) {
      const item = {
        solarDate: cur,
        lunarDay: lunar.lunarDay,
        lunarMonth: lunar.lunarMonth,
        lunarYear: lunar.lunarYear,
        isLeap: lunar.isLeap,
        monthLength: lunar.monthLength,
        kind,
      };
      item.summary = formatSummary(item);
      item.description = formatDescription(item);
      results.push(item);
    }

    cur = nxt;
  }

  return results;
}

function escapeIcsText(value) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n/g, "\\n")
    .replace(/\n/g, "\\n");
}

function foldIcsLine(line, limit = 75) {
  if (Buffer.byteLength(line, "utf8") <= limit) {
    return line;
  }
  const parts = [];
  let current = "";
  let currentBytes = 0;

  for (const ch of line) {
    const chBytes = Buffer.byteLength(ch, "utf8");
    if (currentBytes + chBytes > limit && current.length > 0) {
      parts.push(current);
      current = " " + ch;
      currentBytes = 1 + chBytes;
    } else {
      current += ch;
      currentBytes += chBytes;
    }
  }
  if (current.length > 0) {
    parts.push(current);
  }
  return parts.join("\r\n");
}

function formatUtcStamp(dateObj) {
  const d = dateObj || new Date();
  return (
    `${d.getUTCFullYear()}${pad2(d.getUTCMonth() + 1)}${pad2(d.getUTCDate())}` +
    `T${pad2(d.getUTCHours())}${pad2(d.getUTCMinutes())}${pad2(d.getUTCSeconds())}Z`
  );
}

export function buildIcsContent(days, dtstamp = null) {
  const stamp = formatUtcStamp(dtstamp);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//LichAnChay//VN//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Lịch Ăn Chay",
    "X-WR-TIMEZONE:Asia/Ho_Chi_Minh",
  ];

  for (const item of days) {
    const dtstart = formatYmd(item.solarDate);
    const dtend = formatYmd(addDaysUtc(item.solarDate, 1));
    const uid = `anchay-${dtstart}@lichanchay.vn`;
    const summary = escapeIcsText(item.summary);
    const desc = escapeIcsText(item.description);
    const alarmPrev = escapeIcsText(`Ngày mai ăn chay (${item.summary})`);
    const alarmDay = escapeIcsText(`Hôm nay là ngày ăn chay (${item.summary})`);

    lines.push(
      "BEGIN:VEVENT",
      `UID:${uid}`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${dtstart}`,
      `DTEND;VALUE=DATE:${dtend}`,
      `SUMMARY:${summary}`,
      `DESCRIPTION:${desc}`,
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "TRIGGER:-PT5H",
      `DESCRIPTION:${alarmPrev}`,
      "END:VALARM",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "TRIGGER:PT7H",
      `DESCRIPTION:${alarmDay}`,
      "END:VALARM",
      "END:VEVENT"
    );
  }

  lines.push("END:VCALENDAR");
  return lines.map((l) => foldIcsLine(l)).join("\r\n") + "\r\n";
}

export function generateIcsFile(startYear, endYear, outputPath) {
  const days = collectVegetarianDays(startYear, endYear);
  const content = buildIcsContent(days);
  fs.mkdirSync(path.dirname(path.resolve(outputPath)), { recursive: true });
  fs.writeFileSync(outputPath, content, "utf8");
  return days.length;
}

function parseCliArgs(argv) {
  const currentYear = new Date().getFullYear();
  let startYear = currentYear;
  let endYear = null;
  let output = "lich_an_chay.ics";

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--start-year" && i + 1 < argv.length) {
      startYear = Number(argv[++i]);
    } else if (arg === "--end-year" && i + 1 < argv.length) {
      endYear = Number(argv[++i]);
    } else if (arg === "--output" && i + 1 < argv.length) {
      output = argv[++i];
    }
  }
  if (endYear === null) {
    endYear = startYear + 4;
  }
  return { startYear, endYear, output };
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  const { startYear, endYear, output } = parseCliArgs(process.argv.slice(2));
  try {
    const count = generateIcsFile(startYear, endYear, output);
    console.log(
      `Đã tạo thành công ${count} ngày ăn chay (${startYear}-${endYear}) -> ${output}`
    );
  } catch (err) {
    console.error(`Lỗi tham số: ${err.message}`);
    process.exit(1);
  }
}
