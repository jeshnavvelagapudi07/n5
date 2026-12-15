import { h, fill, page, btnLink, link, chip, bar, ring, station, icon, crumbs, STATUS_LABEL } from "../ui.js";
import * as D from "../data.js";
import * as store from "../store.js";
import { steps, nextStep } from "./lesson.js";
import { fmtDuration, pct } from "../util.js";
import { nextDue } from "../srs.js";
import { kanaProgress } from "./kana.js";
import { bestMock } from "./jlpt.js";
import { accountsEnabled } from "../config.js";
import * as auth from "../auth.js";
import { nextExamDates, makePlan, iso, parseIso, paceWords } from "../plan.js";
import * as SP from "../studyplan.js";
import { aiError } from "../aiui.js";

/** The single most useful thing to do next on a line (N5 by default; lessons tell which). */
export function recommend(lessons) {
  const lv = D.levelOf(lessons[0]?.id || 1);
  for (const l of lessons) {
    if (!store.lessonDone(l.id)) {
      const s = nextStep(l) || { href: `#/lesson/${l.id}/test`, title: "Lesson test" };
      return { href: s.href, title: `Lesson ${l.id}: ${s.title}`, sub: l.theme, no: l.id, lesson: l.id };
    }
    if (l.checkpointAfter && l.id > (store.settings().known || 0) && !store.testInfo(`cp${l.id / 5}`)?.passed) {
      return { href: `#/checkpoint/${l.id / 5}`, title: `Checkpoint test ${l.id / 5}`, sub: `Lessons ${l.id - 4}–${l.id}`, no: `C${l.id / 5}` };
    }
  }
  if (lv === "n3") return bestMock("n3")?.passed ? { href: "#/reviews", title: "Keep reviewing", sub: "N3 complete: keep your words and kanji fresh", no: "✓" }
    : { href: "#/n3/mock", title: "JLPT N3 mock exam", sub: "Language knowledge, reading and listening", no: "試" };
  if (lv === "n4") return bestMock("n4")?.passed ? { href: "#/reviews", title: "Keep reviewing", sub: "N4 complete: keep your words and kanji fresh", no: "✓" }
    : { href: "#/n4/mock", title: "JLPT N4 mock exam", sub: "The full exam format, timing and scoring", no: "試" };
  if (!bestMock()?.passed) return { href: "#/mock", title: "JLPT N5 mock exam", sub: "The full exam format, timing and scoring", no: "試" };
  return { href: "#/n4", title: "On to N4", sub: "N5 complete: start lesson 26", no: "N4" };
}

/* ---------- streak and streak freezes ---------- */

const streakText = (n) => n + "-day streak · " + store.freezes() + " freezes";
const UPCOMING = [
  { id: "n2", name: "N2", title: "Upper intermediate", desc: "Work and university level. About 6,000 words and 1,000 kanji." },
  { id: "n1", name: "N1", title: "Advanced", desc: "Complex texts and fast speech. About 10,000 words and 2,000 kanji." },
];

function greeting() {
  const hr = new Date().getHours();
  return hr >= 5 && hr < 11 ? ["おはよう", "Good morning"] : hr >= 11 && hr < 18 ? ["こんにちは", "Good afternoon"] : ["こんばんは", "Good evening"];
}

/** Landing page: what to do now, and every level as a line on the route map. */
export async function levels(full = false) {
  const [lessons, n4, n3] = await Promise.all([D.lessons(), D.lessons("n4"), D.lessons("n3")]);
  const n3Passed = n3.filter((l) => store.lessonDone(l.id)).length;
  const startedN3 = n3.some((l) => store.get().lessons[l.id]) || (store.settings().known || 0) > 50;
  const n4Passed = n4.filter((l) => store.lessonDone(l.id)).length;
  const startedN4 = n4.some((l) => store.get().lessons[l.id]) || (store.settings().known || 0) > 25;
  const hp = kanaProgress("h"), kp = kanaProgress("k");
  const kanaDone = hp.done + kp.done, kanaTotal = hp.total + kp.total;
  const passedLessons = lessons.filter((l) => store.lessonDone(l.id)).length;
  const startedN5 = lessons.some((l) => store.get().lessons[l.id]) || (store.settings().known || 0) > 0;
  const due = store.dueKeys().length;
  const current = startedN3 || n4Passed === 25 ? n3 : startedN4 || passedLessons === lessons.length ? n4 : lessons;
  const rec = recommend(current);
  const recLine = D.levelOf(current[0].id);
  const [jaHi, enHi] = greeting();
  const name = accountsEnabled() && auth.user()?.name ? auth.user().name.trim().split(/\s+/)[0] : "";
  const nextKana = !hp.done || hp.done < hp.total ? "h" : "k";

  const cont = startedN5 || startedN4 || startedN3
    ? { eyebrow: `Continue on the ${recLine.toUpperCase()} line`, title: rec.lesson ? rec.sub : rec.title, sub: rec.lesson ? "Next step · " + rec.title.replace(/^Lesson \d+: /, "") : rec.sub, href: rec.href, plate: station(recLine, rec.no, "lg"), glyph: "道", cta: "Continue →" }
    : kanaDone && kanaDone < kanaTotal
      ? { eyebrow: "Continue the kana course", title: nextKana === "h" ? "Hiragana" : "Katakana", sub: `${kanaDone} of ${kanaTotal} units passed`, href: `#/kana/${nextKana}`, plate: station("kana", kanaDone + 1, "lg"), glyph: nextKana === "h" ? "あ" : "ア", cta: "Continue →" }
      : { eyebrow: "Start here", title: kanaDone ? "Start the N5 course" : "Learn hiragana first", sub: kanaDone ? "Lesson 1 is waiting: greetings, names and jobs." : "The first Japanese alphabet, five sounds at a time, with audio and typing practice.", href: kanaDone ? "#/n5" : "#/kana/h", plate: station(kanaDone ? "n5" : "kana", 1, "lg"), glyph: kanaDone ? "道" : "あ", cta: "Let's go →" };

  const active = startedN5 || startedN4 || startedN3 || kanaDone === kanaTotal ? recLine : "kana";
  const rows = [
    ["kana", "Kana", kanaDone, kanaTotal, "#/kana", "Learn hiragana and katakana"],
    ["n5", "N5", passedLessons, 25, "#/n5", "25 lessons in a clear order"],
    ["n4", "N4", n4Passed, 25, "#/n4", "Lessons 26–50 with checkpoints and mock exams"],
    ["n3", "N3", n3Passed, 25, "#/n3", "Lessons 51–75 with intermediate reading and listening"],
    ...UPCOMING.map(l => [l.id,l.name,0,25,null,l.desc]),
  ];
  if (full === true) {
    return page({ title:"Courses", cls:"catalog" },
      h("div", { class:"levels course-grid expanded" }, rows.map(([id,name,count,total,href,desc]) => {
        const here = active === id, mock = examPath(id);
        return h("article", { class:"card level-card " + id + (!href ? " soon" : here ? " current" : ""), "data-line":id },
          h("div",{class:"row"}, icon(href ? "book-open" : "lock"), h("h2", {}, name),
            here ? chip("You're here") : null),
          h("p",{class:"sub"},desc),
          h("div",{class:"row"},ring(count/total,{size:48,label:count+" of "+total+" completed"}),h("strong",{},count+"/"+total)),
          href ? btnLink(href,count===total ? "Review" : count || here && startedN5 ? "Continue" : "Start",here ? "primary wide" : "wide")
            : h("button",{class:"btn btn-block",disabled:true},"Coming soon"),
          !href ? null : h("div",{class:"row shortcuts"},
            id==="kana" ? [btnLink("#/kana/h/final","Kana test","quiet"),btnLink("#/kana/read","Reading drills","quiet")]
              : [btnLink(mock,"Mock exams","quiet"),btnLink(mock+"/drill/kreading","Drills","quiet")]));
      })),btnLink("#/placement","Find my level","small","gauge"));
  }
  const state = store.get();
  if (active==="kana" && !kanaDone && !state.settings.placed &&
      ![state.xp,state.activity,state.tests,state.srs,state.diary,state.reading,state.talks,state.mistakes].some(x=>Object.keys(x).length)) {
    return page({ title:"Welcome to Nihongo Michi", cls:"dashboard welcome" },
      h("div",{class:"card welcome-card"},station("kana",1,"lg"),
        h("h2",{},"Your first five sounds"),h("p",{class:"sub"},"Learn to read, hear and write hiragana at your own pace."),
        btnLink("#/kana/h","Start with kana","primary"),
        btnLink("#/placement","I already know kana → placement test","placement-cta")));
  }
  const level = active==="kana" ? "Kana" : active.toUpperCase();
  const n = store.streak(), date = parseIso(state.settings.examDate);
  const days = date ? makePlan(date,0).days : -1;
  const suggestion = h("article",{class:"card today-tile suggest","aria-live":"polite"});
  // Optional library data must never delay Continue or block offline study.
  suggest(recLine).then(([href,text,action])=>fill(suggestion,h("h3",{},"Try next"),h("strong",{},text),btnLink(href,action)));
  return page({cls:"dashboard",title:[h("span",{},h("span",{lang:"ja"},jaHi)," ",enHi,name ? ", "+name : "","."),
    h("span",{class:"chip streak-line",title:store.freezeSaved() ? "A freeze saved your streak" : store.freezes()+" streak freezes available"},
      icon("flame",{size:16}),n+" day"+(n===1?"":"s"))]},
    h("article",{class:"card resume"},
      h("div",{class:"row"},h("strong",{class:"eyebrow"},rec.lesson && active!=="kana" ? level+" · Lesson "+rec.lesson : level),
        btnLink("#/courses", level+" · Change level","quiet")),
      h("h2",{},cont.title),h("p",{class:"sub"},cont.sub),btnLink(cont.href,"Continue","primary","arrow-right")),
    h("h2",{},"Today"),
    h("div",{class:"today-grid"},
      h("article",{class:"card today-tile"},h("h3",{},"Reviews due"),h("strong",{class:"due-number"},String(due)),btnLink("#/reviews","Start")),
      h("article",{class:"card today-tile"},goalRing(),btnLink("#/progress","Progress")),suggestion),
    days>=0 ? link("#/progress","JLPT "+(state.settings.examLevel||recLine).toUpperCase()+" in "+days+" day"+(days===1?"":"s")+" · plan") : null);
}

function examPath(level) {
  return level==="n5" ? "#/mock" : "#/"+level+"/mock";
}

async function suggest(level) {
  if (store.mistakes().some(m=>Date.now()-m.last>=86400000)) return ["#/mistakes","Past mistakes","Fix"];
  const stories = await D.json("stories.json",".").catch(()=>[]);
  const story = stories.find(s=>store.storyUnlocked(s) && !store.get().reading[s.id]?.done);
  if (story) return ["#/read/"+story.id,"New story","Read"];
  const missions = await D.json("missions.json",".").catch(()=>[]);
  const mission = missions.find(m=>m.level===level && store.talkStars(m.id)<3);
  return mission ? ["#/missions/"+mission.id,"Role-play","Speak"] : [examPath(level)+"/drill/kreading","Word drill","Try"];
}

export function practice() {
  const lesson = Array.from({length:75},(_,i)=>i+1).find(n=>!store.lessonDone(n)) || 75;
  const level = D.levelOf(lesson), mock = examPath(level);
  const group = (title,rows) => h("section",{},h("h2",{},title),
    h("div",{class:"tool-grid"},rows.map(([href,ico,name,desc]) =>
      h("a",{class:"card tool",href},icon(ico),h("div",{},h("strong",{},name),h("p",{class:"sub"},desc))))));
  return page({title:"Practice",cls:"tools"},
    group("Read & listen",[
      ["#/read","book-open","Reading library","Listen to stories and check your understanding."],
      [mock+"/drill/task","audio-lines","Listening drills","Listen for the next action."]
    ]),
    group("Speak & write",[
      ["#/chat","message-circle","Talk","Have a conversation with Sora."],
      ["#/missions","milestone","Missions","Role-play everyday situations."],
      ["#/diary","notebook-pen","Diary","Write about your day."],
      ["#/lesson/"+lesson+"/speak","mic","Speaking and shadowing","Repeat lines from lesson "+lesson+"."],
      ["#/lesson/"+lesson+"/write","pen-line","Handwriting","Trace kanji from lesson "+lesson+"."]
    ]),
    group("Test yourself",[
      [mock+"/drill/kreading","list-checks","Mondai drills","Practise "+level.toUpperCase()+" word readings."],
      ...["n5","n4","n3"].map(l=>[examPath(l),"scroll-text",l.toUpperCase()+" mock exams","Try a timed paper or choose a drill."]),
      ["#/mistakes","book-marked","Mistake notebook","Revisit missed questions."],
      ["#/import","type","Import your own text","Study words in a passage you choose."]
    ]));
}

/* ---------- exam goal: level, date, lessons studied before; countdown, pace and the study plan ---------- */

const longDate = (d) => d.toLocaleDateString("en", { weekday: "short", day: "numeric", month: "long", year: "numeric" });
const shortDate = (d) => d.toLocaleDateString("en", { day: "numeric", month: "long" });
const range = (ns) => {
  const out = [];
  for (const n of ns) { const r = out[out.length - 1]; if (r && n === r[1] + 1) r[1] = n; else out.push([n, n]); }
  return out.map(([a, b]) => (a === b ? `${a}` : `${a}–${b}`)).join(", ");
};
let making = false;

export function planCard() {
  const card = h("section", { class: "card plan", "aria-label": "Exam goal" });
  let expanded = false;
  let aiErr = null;
  const set = (k, v) => { expanded = false; store.setSetting(k, v); draw(); };
  const remake = async () => {
    if (making) return;
    making = true; draw();
    try { aiErr = (await SP.make()).error || null; } finally { making = false; }
    draw();
  };
  const draw = () => {
    const st = store.settings();
    const level = st.examLevel;
    const date = parseIso(st.examDate);
    const LV = (level || "n5").toUpperCase();
    const total = SP.lastLesson(level);
    const left = level ? SP.lessonsLeft(level) : [];
    const p = level && date ? makePlan(date, left.length, new Date(), total) : null;
    card.classList.toggle("compact-goal", !!p);
    const setup = (eyebrow, title, sub, ...body) => fill(card,
      h("div", { class: "plan-ico", "aria-hidden": "true" }, icon("calendar-days", { size: 26 })),
      h("div", { class: "plan-body" }, h("p", { class: "eyebrow" }, eyebrow), h("p", { class: "big-title" }, title), h("p", { class: "sub" }, sub), ...body));
    if (!level) {
      return setup("Exam goal", "Which JLPT are you taking?", "Pick your level, then your exam day. You get a countdown and a study plan that finishes the lessons with time left for mock exams.",
        h("div", { class: "row" },
          h("button", { type: "button", class: "btn small", onclick: () => set("examLevel", "n5") }, "JLPT N5"),
          h("button", { type: "button", class: "btn small", onclick: () => set("examLevel", "n4") }, "JLPT N4"),
          h("button", { type: "button", class: "btn small", onclick: () => set("examLevel", "n3") }, "JLPT N3")));
    }
    if (!p || p.past) {
      const [a, b] = nextExamDates();
      const other = h("input", { type: "date", class: "answer-input", "aria-label": "Another exam date", min: iso(new Date()),
        onchange: (e) => e.target.value && set("examDate", e.target.value) });
      return setup(p?.past ? "Your exam day has passed" : `Exam goal · JLPT ${LV}`, `When is your JLPT ${LV}?`,
        "The JLPT is held on the first Sunday of July and December (dates can differ outside Japan).",
        h("div", { class: "row" },
          [a, b].map((d) => h("button", { type: "button", class: "btn small", onclick: () => set("examDate", iso(d)) }, longDate(d))),
          h("label", { class: "plan-other" }, "or ", other)),
        h("div", { class: "row" }, h("button", { type: "button", class: "btn ghost small", onclick: () => set("examLevel", null) }, "Change level")));
    }
    const plan = SP.current();
    if (!plan && !making) queueMicrotask(remake); // made once for this goal, then kept
    const msg = !left.length
      ? `All ${total} lessons done. Now take the mock exams, drill the もんだい types you miss, and keep up your reviews.`
      : p.mocksFrom
        ? `Pace: ${paceWords(p)} to finish the ${left.length} left by ${shortDate(p.finishBy)}, then mock exams until the day.`
        : `Pace: ${paceWords(p)} to finish the ${left.length} left before the exam.`;
    return fill(card,
      h("div",{class:"goal-strip"},
        h("button",{type:"button",class:"btn small","aria-expanded":String(expanded),onclick:()=>{ expanded=!expanded; draw(); card.querySelector("button").focus(); }},
          "JLPT " + LV + " · " + date.toLocaleDateString("en-US",{weekday:"short",month:"long",day:"numeric",year:"numeric"}) + " · ",
          h("span", { class: "plan-count" }, h("span", { class: "n" }, String(p.days)), h("span", { class: "u" }, p.days === 1 ? "day" : "days")),
          expanded ? " ▴" : " ▾"),
        h("button",{type:"button", class:"btn small",onclick:()=>{expanded=false;set("examDate",null);}}, "Change")),
      h("div", { class: "plan-body", hidden:!expanded },
        h("p", { class: "eyebrow" }, `to JLPT ${LV} · ${longDate(date)}`),
        h("p", { class: "plan-msg" }, msg),
        p.tight && left.length ? h("p", { class: "sub" }, icon("triangle-alert", { size: 16 }), " That's a fast pace. Do a little every day, and keep reviews short.") : null,
        st.known ? h("p", { class: "sub" }, `Lessons 1–${Math.min(st.known, total)} count as studied before. Take their tests any time to check.`) : null,
        making ? h("p", { class: "ai-wait", role: "status" }, h("span", { class: "dots", "aria-hidden": "true" }, h("i"), h("i"), h("i")), " Making your study plan…")
          : plan ? planView(plan, left) : null,
        aiErr ? aiError(aiErr) : null,
        h("div", { class: "row" },
          left.length ? null : btnLink(level === "n5" ? "#/mock" : `#/${level}/mock`, "Mock exams →", "primary small"),
          h("button", { type: "button", class: "btn ghost small", onclick: () => set("examDate", null) }, "Change goal"),
          plan && !making ? h("button", { type: "button", class: "btn ghost small", onclick: remake }, "Make a new plan") : null)));
  };
  draw();
  return card;
}

function planView(plan, left) {
  const { i, from } = SP.weekOf(plan);
  const todo = new Set(left);
  const now = plan.weeks[i] ? plan.weeks[i].lessons.filter((n) => todo.has(n)) : [];
  const later = plan.weeks.slice(0, i).flatMap((w) => w.lessons).filter((n) => todo.has(n));
  const list = [...later, ...now];
  const p = makePlan(parseIso(plan.date), left.length, new Date(), SP.lastLesson(plan.level));
  const prediction = plan.prediction || SP.predictText(SP.currentPace(plan.level, left.length), p, left.length);
  return h("div", { class: "study-plan" },
    h("p", { class: "plan-predict" }, h("strong", {}, "Prediction: "), prediction),
    plan.summary ? h("p", {}, plan.summary) : null,
    list.length
      ? h("p", { class: "plan-week" }, h("strong", {}, "This week: "), `lesson${list.length > 1 ? "s" : ""} ${range(list)}`, later.length ? ` (${later.length} carried over)` : "", plan.weeks[i]?.focus ? ` · ${plan.weeks[i].focus}` : "")
      : left.length && i >= plan.weeks.length ? h("p", { class: "plan-week" }, `The plan's weeks are over with ${left.length} lessons left. Make a new plan to spread them again.`) : null,
    h("details", {},
      h("summary", {}, `Week by week (${plan.weeks.length} week${plan.weeks.length > 1 ? "s" : ""})`),
      h("ol", { class: "plan-weeks" }, plan.weeks.map((w, k) => h("li", { class: k === i ? "now" : k < i ? "past" : "" },
        h("strong", {}, `Week ${k + 1} · ${shortDate(from(k))}: `), w.lessons.length ? `lesson${w.lessons.length > 1 ? "s" : ""} ${range(w.lessons)}` : "reviews", w.focus ? ` · ${w.focus}` : ""))),
      plan.mocks ? h("p", {}, h("strong", {}, "Before the exam: "), plan.mocks) : null,
      plan.tips?.length ? h("ul", { class: "plan-tips" }, plan.tips.map((t) => h("li", {}, t))) : null),
    h("p", { class: "sub ai-note" }, plan.source === "ai"
      ? [icon("sparkles", { size: 14 }), " Planned by AI from your progress · can make mistakes"]
      : "An even pace through the lessons left. With the AI on (Settings), the plan is made from your progress."));
}

/* ---------- a line's course page ---------- */

const LINE = {
  n3: { title: "JLPT N3", eyebrow: "The N3 line · Intermediate Japanese", lead: "Build on N4 in 25 themed lessons. Learn to compare options, explain a change of plan and follow a news report. Check your progress every five lessons, then try the five timed mock exams." },
  n5: { title: "JLPT N5", eyebrow: "The N5 line · Basic Japanese", lead: "25 lessons in a clear order: words, then grammar, then kanji. After each lesson there's a JLPT-style test, plus spaced reviews so you don't forget." },
  n4: { title: "JLPT N4", eyebrow: "The N4 line · Elementary Japanese", lead: "25 lessons in a clear order: plain form, giving and receiving, conditionals, passive, causative and polite speech." },
};

/** Counts of learned items that belong to a level: words and grammar by id, kanji by lesson. */
function levelCounts(lv, lessons) {
  const srs = Object.keys(store.get().srs);
  const ks = new Set(lessons.flatMap((l) => l.kanji));
  return {
    vocab: srs.filter((k) => k.startsWith(`v:${lv}-`)).length,
    grammar: srs.filter((k) => k.startsWith(`g:${lv}-`)).length,
    kanji: srs.filter((k) => k.startsWith("k:") && ks.has(k.slice(2))).length,
  };
}

export const home = () => course("n5");
export const homeN4 = () => course("n4");
export const homeN3 = () => course("n3");

async function course(lv) {
  const lessons = await D.lessons(lv);
  const L = LINE[lv];
  const total = { vocab: lessons.reduce((a, l) => a + l.vocab.count, 0), grammar: lessons.reduce((a, l) => a + l.grammar.length, 0), kanji: lessons.reduce((a, l) => a + l.kanji.length, 0) };
  const s = store.get();
  const fresh = !lessons.some((l) => s.lessons[l.id] || store.lessonDone(l.id));
  const first = lessons[0].id;
  const rec = recommend(lessons);
  const due = store.dueKeys().length;
  const c = levelCounts(lv, lessons);
  const nd = nextDue(s.srs, Date.now());
  const streak = store.streak();
  const passed = lessons.filter((l) => store.lessonDone(l.id)).length;

  return page({ title: L.title, eyebrow: L.eyebrow, crumbs: crumbs(["#/", "Home"], lv.toUpperCase()), cls: `course line-${lv}`,
    lead: fresh ? L.lead : null },
    fresh && lv === "n5" ? h("p", { class: "sub" }, "New to Japanese? Learn hiragana and katakana first: ", link("#/kana", "the kana course"), ".") : null,
    fresh && lv === "n3" ? h("p", { class: "sub" }, "Need a refresher? ", link("#/n4", "Review the N4 line"), " before lesson 51.") : null,
    fresh && lv === "n4" ? h("p", { class: "sub" }, "Coming from another course? N4 assumes everything in N5: ", link("#/n5", "the N5 line"), " is there to review.") : null,
    h("div", { class: "course-top" },
      h("div", { class: "card next" },
        h("div", { class: "next-row" },
          station(lv, rec.no, "lg"),
          h("div", {},
            h("p", { class: "eyebrow" }, fresh ? "Start here" : "Up next"),
            h("p", { class: "big-title" }, rec.title),
            h("p", { class: "sub" }, rec.sub),
            btnLink(rec.href, fresh ? `Start lesson ${first} →` : "Continue →", "primary")))),
      h("div", { class: "card course-stats" },
        ring(passed / lessons.length, { size: 104, stroke: 8, label: `${passed} of ${lessons.length} lessons done`, center: [String(passed), h("small", {}, `of ${lessons.length}`)] }),
        h("div", { class: "stat-rows" }, statRow("Words", c.vocab, total.vocab), total.kanji ? statRow("Kanji", c.kanji, total.kanji) : null, statRow("Grammar", c.grammar, total.grammar)),
        h("div", { class: "foot today-foot" + (streak ? " lit" : "") }, icon("flame", { size: 18 }), streak ? streakText(streak) : "Meet your goal to start a streak.",
          h("span", { style: "margin-left:auto" }, due ? link("#/reviews", `${due} reviews due`) : nd ? `Next review in ${fmtDuration(nd - Date.now())}` : null)))),
    h("div", { class: "section-title" }, h("h2", {}, `The ${lv.toUpperCase()} line`), h("p", { class: "sub" }, lv === "n3" ? "25 stations · 5 checkpoints · 5 mock exams" : lv === "n5" ? "25 stations · 5 checkpoints · the mock exam" : "25 stations · checkpoints and the mock exam are coming")),
    pathView(lessons, rec.lesson));
}

function statRow(label, n, total) {
  return h("div", { class: "stat-row" }, h("span", {}, label), h("span", { class: "n" }, `${n}/${total}`), bar(pct(n, total), label, "thin"));
}

export function pathView(lessons, current = null) {
  const groups = [];
  for (let g = 0; g < 5; g++) groups.push(lessons.slice(g * 5, g * 5 + 5));
  const lv = D.levelOf(lessons[0].id);
  let n = 0;
  return h("ol", { class: `path ${lv}` }, groups.map((ls, g) => [
    ls.map((l) => {
      const st = store.lessonStatus(l.id);
      const all = steps(l);
      const done = all.filter((s) => store.stepDone(l.id, s.key)).length;
      const here = l.id === current;
      return h("li", { class: `node ${st} ${here ? "current" : ""}`, style: `--n:${n++}` }, h("a", { href: `#/lesson/${l.id}`, "aria-current": here ? "step" : null },
        h("span", { class: "num" }, l.id),
        h("span", { class: "info" }, h("span", { class: "t" }, l.theme, here ? h("span", { class: "here" }, "You are here") : null), h("span", { class: "sub" }, l.canDo)),
        h("span", { class: "state" }, chip(STATUS_LABEL[st], st), done && !store.lessonDone(l.id) ? h("span", { class: "sub" }, `${done}/${all.length} steps`) : null)));
    }),
    ls.at(-1)?.checkpointAfter || lv === "n5" ? checkpointNode(ls.at(-1).id / 5, n++) : null,
  ]), mockNode(n, lv));
}

function checkpointNode(k, n) {
  const t = store.testInfo(`cp${k}`);
  return h("li", { class: `node test ${t?.passed ? "passed" : ""}`, style: `--n:${n}` }, h("a", { href: `#/checkpoint/${k}` },
    h("span", { class: "num" }, icon("flag", { size: 18 })),
    h("span", { class: "info" }, h("span", { class: "t" }, `Checkpoint ${k}`), h("span", { class: "sub" }, `Lessons ${k * 5 - 4}–${k * 5}: vocabulary, grammar, reading, listening`)),
    h("span", { class: "state" }, t ? chip(`Best ${t.best}%`, t.passed ? "passed" : "started") : chip("Not taken", "new"))));
}

function mockNode(n, lv = "n5") {
  const t = bestMock(lv);
  return h("li", { class: `node test mock ${t?.passed ? "passed" : ""}`, style: `--n:${n}` }, h("a", { href: lv === "n5" ? "#/mock" : `#/${lv}/mock` },
    h("span", { class: "num" }, icon("graduation-cap", { size: 22 })),
    h("span", { class: "info" }, h("span", { class: "t" }, `JLPT ${lv.toUpperCase()} mock exams`), h("span", { class: "sub" }, lv === "n3" ? "5 full exams + random · 3 scored sections" : lv === "n5" ? "5 full exams + random: real format, timing and scoring" : "A full exam + random: real N4 format, timing and scoring")),
    h("span", { class: "state" }, t ? chip(`Best ${t.best}/180`, t.passed ? "passed" : "started") : chip("Not taken", "new"))));
}

function goalRing() {
  const xp = store.dailyXP(), goal = store.settings().goal;
  const label = xp + " of " + goal + " XP";
  return h("div", { class: "row daily-goal" },
    ring(xp / goal, { size: 48, label, center: xp >= goal ? "★" : null }),
    h("div", {}, h("strong", {}, xp >= goal ? "Goal reached!" : "Daily goal"), h("p", { class: "sub" }, label)));
}
