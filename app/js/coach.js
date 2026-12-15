import * as store from "./store.js";
import * as ai from "./ai.js";
import { h, link, btn } from "./ui.js";
import { today, hash } from "./util.js";
import { object, array, string } from "./feedback.js";
import { isDue } from "./srs.js";

export function summary(s, now = new Date()) {
  const monday = new Date(now);
  monday.setDate(now.getDate() - (now.getDay()+6)%7);
  const xp = [0,0,0,0];
  for (let i = -21; i < 7; i++) {
    const day = new Date(monday);
    day.setDate(day.getDate()+i);
    xp[Math.floor((i+21)/7)] += s.xp[today(day)] || 0;
  }
  const lessons = [], srs = {};
  let overdue = 0;
  for (let i = 1; i <= 75; i++) {
    const scores = s.lessons[i]?.scores;
    if (i <= s.settings.known || (scores?.test >= 70 && scores.ktest >= 70)) lessons.push(i);
  }
  for (const [key,item] of Object.entries(s.srs)) {
    const counts = srs[key[0]] ||= {};
    counts[item.s] = (counts[item.s] || 0) + 1;
    if (isDue(item,now.getTime())) overdue++;
  }
  const mocks = Object.entries(s.tests).filter(([key]) => /^jlpt-n[345]-\d+$/.test(key))
    .map(([key,t]) => ({ level:key.split("-")[1], ...t.history?.at(-1) }))
    .sort((a,b) => b.date-a.date).slice(0,5)
    .map(({level,lang,reading,listen,mondai}) => ({level,lang,reading,listen,mondai}));
  // Never include typed answers, diary entries, transcripts, names or notebook text.
  const weak = Object.values(s.mistakes).sort((a,b) => b.wrong-a.wrong || b.last-a.last).slice(0,10)
    .map(({q,wrong}) => ({ section:q.section, lesson:q.ref?.lesson, grammar:q.ref?.grammar?.[0], wrong }));
  return { week: today(monday), lessons, srs, overdue, xp, mocks, weak, exam:s.settings.examDate, goal:s.settings.goal };
}

export function plan(s) {
  const next = Array.from({length:75},(_,i)=>i+1).filter(n => !s.lessons.includes(n)).slice(0,2);
  const mock = s.mocks[0];
  const weakest = mock && [["language",mock.lang/(mock.level === "n3" ? 60 : 120)],["reading",mock.reading/60],["listening",mock.listen/60]]
    .filter(([,v]) => Number.isFinite(v)).sort((a,b)=>a[1]-b[1])[0]?.[0];
  const tasks = [];
  if (s.overdue) tasks.push({ text: "Start with " + Math.min(20,s.overdue) + " due reviews", href:"#/reviews" });
  for (const n of next) tasks.push({ text: "Work through lesson " + n, href:"#/lesson/" + n });
  if (s.weak.length) tasks.push({ text: "Retry " + s.weak.length + " missed questions", href:"#/mistakes" });
  tasks.push(weakest ? { text:"Practise " + weakest + " in a mock", href: mock.level === "n5" ? "#/mock" : "#/" + mock.level + "/mock" }
    : { text:"Read a story or work toward its unlock lesson", href:"#/read" });
  if (tasks.length < 3) tasks.push({ text:"Write three sentences", href:"#/diary" });
  if (tasks.length < 3) tasks.push({ text:"Try a conversation", href:"#/missions" });
  for (const [href,text] of [["#/diary","Write a diary entry"],["#/missions","Try a conversation"],["#/read","Read a short story"],["#/reviews","Review due items"]]) {
    if (tasks.length < 5 && !tasks.some(t => t.href === href)) tasks.push({ href,text });
  }
  return { message: "Aim for " + s.goal + " XP a day. Study new material on Monday and Tuesday, practise on Wednesday and Thursday, then review and catch up over the weekend.", tasks };
}

const validLink = href => /^#\/(reviews|mistakes|read|diary|missions|mock|n[34]\/mock|lesson\/([1-9]|[1-6]\d|7[0-5]))$/.test(href);
export function verified(candidate, base) {
  if (typeof candidate?.message !== "string" || !Array.isArray(candidate.tasks) ||
    candidate.tasks.length < 3 || candidate.tasks.length > 5 ||
    !candidate.tasks.every(t => typeof t?.text === "string" && t.text.trim() && validLink(t.href) && base.tasks.some(b => b.href === t.href)) ||
    new Set(candidate.tasks.map(t => t.href)).size !== candidate.tasks.length) return base;
  return { message:candidate.message.slice(0,500), tasks:candidate.tasks.map(t => ({ href:t.href,text:t.text.slice(0,140) })) };
}

const schema = object({ message:string, tasks:array(object({ text:string, href:string })) });
export function weeklyCard() {
  const info = summary(store.get()), week = info.week;
  const card = h("section", { class:"card weekly-coach" });
  const current = () => store.get().coach.week === week ? store.get().coach : {};
  const base = current().base || plan(info);
  let expanded = false;
  function draw() {
    const display = verified(current().ai,base);
    const notice = h("p", { role:"status", class:"sub" });
    const ask = btn("Personalize with AI", async () => {
      ask.setAttribute("aria-busy","true"); ask.disabled = true; ask.querySelector(".lbl").textContent = "Personalizing…";
      notice.textContent = "Preparing your plan…";
      try {
        const payload = JSON.stringify({ info,base });
        const result = await ai.ask({ system:"Rewrite this weekly plan in friendly English. Include the daily XP target and 3–5 specific tasks. Keep the exact supplied links, one per task. Never invent links.",
          turns:payload, schema, cacheKey:"coach-" + week + "-" + hash(payload) });
        if (!card.isConnected) return;
        const safe = verified(result,base);
        store.updateCoach(week,{ base,ai:safe });
        draw();
      } catch (e) { notice.textContent = e.kind === "quota" ? "The free AI limit has been reached. Try again tomorrow." : "AI personalization is unavailable. Try again later."; ask.querySelector(".lbl").textContent = "Personalize with AI"; ask.removeAttribute("aria-busy"); ask.disabled = false; }
    }, "small", "sparkles");
    const canAsk = ai.available() && !current().ai;
    const tasks = display.tasks.filter(t => validLink(t.href));
    const progress = h("strong",{role:"status"});
    const update = () => { progress.textContent = tasks.filter(t=>current().checks?.[t.href]?.done).length + " of " + tasks.length + " done"; };
    update();
    const toggle = btn(expanded ? "Show less" : "Show all (" + tasks.length + ")", () => {
      expanded = !expanded; draw(); card.querySelector("[aria-expanded]").focus();
    },"small");
    toggle.setAttribute("aria-expanded",String(expanded));
    card.replaceChildren(h("div",{class:"row coach-title"},h("h2", {}, "This week's plan"), progress),
      h("p",{class:"sub"}, display === base ? "Aim for " + info.goal + " XP a day this week." : display.message.split(/(?<=[.!?]) /)[0]),
      ...tasks.slice(0,expanded ? tasks.length : 3).map(t => h("div", { class:"row coach-task" },
        h("input", { type:"checkbox", "aria-label":"Done · " + t.text, checked:!!current().checks?.[t.href]?.done,
          onchange:e => { store.updateCoach(week,{ base, checks:{ ...current().checks,[t.href]:{ done:e.target.checked, at:Date.now() } } }); update(); } }),
        link(t.href,t.text))),
      h("div",{class:"row"},tasks.length > 3 ? toggle : null,canAsk ? ask : null),
      canAsk ? h("small", { class:"sub" }, "Personalizing sends study counts, scores, missed topics and your exam date to Google Gemini. No written answers are included.") : "", notice);
    if (!ai.available() && !current().ai) notice.textContent = "AI personalization is unavailable. Your weekly tasks still work.";
  }
  draw();
  return card;
}
