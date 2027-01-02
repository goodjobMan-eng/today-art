// 매일 공휴일 자료를 점검한다. 관보(월력요항) 기준 자료를 구글 공휴일 달력과 견주어 data/holidays.json에 적는다.
import { readFileSync, writeFileSync } from "node:fs";
const OUT = "data/holidays.json";
const get = async u => { const r = await fetch(u, { headers: { "user-agent": "today-pe holiday check" } }); if (!r.ok) throw new Error(u + " " + r.status); return r.text(); };
const src = JSON.parse(await get("https://holidays.hyunbin.page/basic.json"));
let google = null;
try {
  const ics = (await get("https://calendar.google.com/calendar/ical/ko.south_korea%23holiday%40group.v.calendar.google.com/public/basic.ics")).replace(/\r/g, "").replace(/\n /g, "");
  google = new Set(ics.split("BEGIN:VEVENT").slice(1).filter(b => /DESCRIPTION:공휴일/.test(b)).map(b => b.match(/DTSTART;VALUE=DATE:(\d{4})(\d\d)(\d\d)/)).filter(Boolean).map(m => `${m[1]}-${m[2]}-${m[3]}`));
} catch (e) { console.log("구글 달력을 읽지 못함:", e.message); }
const wd = d => new Date(d + "T12:00:00Z").getUTCDay() % 6 !== 0;
const short = n => n.replace(/^대체공휴일\((.+)\)$/, "$1 대체").replace(/^임시공휴일\((.+)\)$/, "임시공휴일 $1").replace("3·1절", "삼일절").replace("1월 1일", "새해 첫날").replace("기독탄신일", "성탄절").replace("부처님 오신 날", "부처님오신날").replace(/^(설날|추석) (전날|다음 날)$/, "$1 연휴").replace("전국동시지방선거", "지방선거");
const d = {}, t = [];
for (const y of Object.keys(src).filter(y => +y >= 2026).sort()) {
  const e = Object.entries(src[y]);
  if (e.length < 14 || e.length > 32) throw new Error(`${y}년 공휴일 수가 이상함: ${e.length}`);
  for (const [day, names] of e) {
    if (!/^\d{4}-\d\d-\d\d$/.test(day)) throw new Error("날짜 형식이 이상함: " + day);
    if (!wd(day)) continue;
    d[day] = short(names[0]);
    if (names.some(n => /임시공휴일/.test(n))) t.push(day);
  }
}
if (!Object.keys(d).length) throw new Error("공휴일이 비어 있음");
if (google) for (const day of Object.keys(d)) if (!google.has(day)) console.log("구글 달력에는 아직 없음:", day, d[day]);
let old = {};
try { old = JSON.parse(readFileSync(OUT, "utf8")); } catch {}
for (const day of t) if (!(old.t || []).includes(day)) console.log("새 임시공휴일:", day, d[day]);
if (JSON.stringify([old.d, old.t]) === JSON.stringify([d, t])) console.log("변경 없음");
else { writeFileSync(OUT, JSON.stringify({ updated: new Date().toISOString().slice(0, 10), d, t }) + "\n"); console.log("고침", Object.keys(d).length, t); }
