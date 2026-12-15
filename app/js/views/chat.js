// Talk in Japanese with Sora: free role-play topics, and a mission for every lesson.
import { h, page, crumbs, notFound, icon, chip } from "../ui.js";
import * as ai from "../ai.js";
import * as D from "../data.js";
import * as store from "../store.js";
import { conversation, avatar, SORA } from "../tutor.js";

// Each topic opens with a fixed line, so starting a conversation costs nothing.
export const TOPICS = [
  { id: "intro", jp: "じこしょうかい", en: "Introduce yourself", ico: "hand",
    role: "a friendly Japanese student meeting the learner for the first time at a school party. Ask about their name, country, job or school, and hobbies, one thing at a time.",
    first: { ja: "初めまして。わたしは 田中です。お名前は？", kana: "はじめまして。わたしは たなかです。おなまえは？", en: "Nice to meet you. I'm Tanaka. What's your name?" } },
  { id: "shop", jp: "かいもの", en: "Shopping", ico: "shopping-bag",
    role: "a shop assistant in a small shop that sells bags, umbrellas, watches and T-shirts, with prices in yen. Help the learner choose and buy something. Use これ, それ, あれ, いくらですか and ～を ください.",
    first: { ja: "いらっしゃいませ。かばんも かさも ありますよ。", kana: "いらっしゃいませ。かばんも かさも ありますよ。", en: "Welcome. We have bags and umbrellas too." } },
  { id: "food", jp: "レストラン", en: "At a restaurant", ico: "utensils",
    role: "a waiter at a small Japanese restaurant. The menu: ramen 800 yen, sushi 1,500 yen, tempura 1,200 yen, curry 900 yen, tea, coffee, juice and beer. Take the learner's order.",
    first: { ja: "いらっしゃいませ。何に しますか。", kana: "いらっしゃいませ。なにに しますか。", en: "Welcome. What will you have?" } },
  { id: "way", jp: "みちを きく", en: "Asking the way", ico: "map",
    role: "a kind person at a station exit. The learner is looking for a place (post office, bank, hospital, convenience store, library). Give simple directions with まっすぐ, みぎ, ひだり, となり, まえ and かど.",
    first: { ja: "すみません、どう しましたか。", kana: "すみません、どう しましたか。", en: "Excuse me, is something wrong? (Can I help?)" } },
  { id: "weekend", jp: "しゅうまつ", en: "Your weekend", ico: "calendar",
    role: "a Japanese friend chatting on Monday morning about what you both did at the weekend and what you will do next weekend. Use past ました forms.",
    first: { ja: "おはよう ございます。週末は 何を しましたか。", kana: "おはよう ございます。しゅうまつは なにを しましたか。", en: "Good morning. What did you do at the weekend?" } },
  { id: "day", jp: "まいにちの せいかつ", en: "Your daily life", ico: "sun",
    role: "a classmate asking about the learner's daily routine: what time they get up, breakfast, how they go to school or work, what they do in the evening.",
    first: { ja: "毎日 何時に 起きますか。", kana: "まいにち なんじに おきますか。", en: "What time do you get up every day?" } },
  { id: "free", jp: "じゆうに はなす", en: "Free talk", ico: "message-circle",
    role: "a friendly Japanese conversation partner. Talk about anything the learner wants to talk about.",
    first: { ja: "こんにちは。今日は 何を 話しましょうか。", kana: "こんにちは。きょうは なにを はなしましょうか。", en: "Hello. What shall we talk about today?" } },
];

/** Learner messages per conversation in the role-play topics. */
export const MAX_TURNS = 15;

const stars = (n) => n ? chip("★".repeat(n) + "☆".repeat(3 - n), "passed") : null;

export function chatList() {
  return page({ title: "Talk in Japanese", eyebrow: "会話 · with Sora", crumbs: crumbs(["#/", "Home"], "Talk") },
    h("div", { class: "card sora-intro" }, avatar(64),
      h("div", {}, h("h2", {}, `Meet ${SORA.name} `, h("span", { lang: "ja", class: "sub" }, `（${SORA.ja}）`)),
        h("p", {}, "Sora is your AI conversation partner: a university student in Tokyo who loves trains, ramen and drawing. Sora talks in easy Japanese, speaks aloud, listens when you use the mic, helps in English when you're stuck, and gives you feedback at the end."),
        h("p", { class: "sub" }, "Every lesson also has its own mission with Sora: open a lesson and choose “Talk with Sora”."))),
    ai.available() ? null : h("p", { class: "notice" }, icon("info", { size: 20 }), h("span", {}, "AI isn't set up on this site yet.")),
    h("a", { class: "btn primary", href: "#/missions" }, "Practice missions"),
    h("h2", {}, "Role-play topics"),
    h("div", { class: "drills topics" }, TOPICS.map((t) => h("a", { class: "card drill topic", href: `#/chat/${t.id}` },
      h("span", { class: "m", lang: "ja" }, icon(t.ico, { size: 18 }), " ", t.jp),
      h("span", { class: "t" }, t.en),
      h("span", { class: "sub", lang: "ja" }, t.first.kana),
      stars(store.talkStars(`topic-${t.id}`))))),
    h("p", { class: "sub" }, "Uses Google's free Gemini AI, so it can stop for the day when the free limit is reached."));
}

export function chat({ id }) {
  const t = TOPICS.find((x) => x.id === id);
  if (!t) throw notFound("That conversation topic doesn't exist.");
  return page({ title: t.en, eyebrow: `会話 · ${t.jp}`, crumbs: crumbs(["#/", "Home"], ["#/chat", "Talk"], t.en) },
    conversation({ key: `topic-${t.id}`, scene: `In this role-play you play ${t.role}`, first: t.first, maxTurns: MAX_TURNS }));
}

/** Talk with Sora about one lesson: a short mission using only what the learner has met so far. */
export async function lessonTalk({ n }) {
  const lessons = await D.allLessons();
  const l = lessons.find((x) => x.id === Number(n));
  if (!l) throw notFound("That lesson doesn't exist.");
  const words = await D.vocab(l.id).catch(() => []);
  const known = lessons.filter((x) => x.id <= l.id).flatMap((x) => x.grammar.map((g) => g.pattern));
  const goals = [l.canDo, ...l.grammar.slice(0, 2).map((g) => `Use ${g.pattern} (${g.function})`)];
  const scene = `You are chatting as yourself with a learner who has just studied lesson ${l.id} of ${l.id > 50 ? "Nihongo Michi N3" : "Minna no Nihongo"} ("${l.theme}").
Lesson goal: ${l.canDo}
Grammar of this lesson: ${l.grammar.map((g) => `${g.pattern} (${g.function})`).join("; ")}.
The learner only knows the grammar of lessons 1–${l.id}${l.id > 50 ? " (N5, N4 and N3 up to this lesson)" : l.id > 25 ? " (all of JLPT N5, and N4 up to this lesson)" : ""}: ${known.join(" / ")}. Never use grammar from later lessons.
Words of this lesson (use several of them, and simple words from earlier lessons): ${words.slice(0, 70).map((w) => `${w.kana} (${w.meaning.split(";")[0]})`).join(", ")}.
Invent a small everyday situation that needs this lesson's Japanese, and play your part in it.`;
  return page({ title: `Talk with Sora · Lesson ${l.id}`, eyebrow: `会話 · ${l.theme}`,
    crumbs: crumbs(["#/", "Home"], [`#/${D.levelOf(l.id)}`, D.levelOf(l.id).toUpperCase()], [`#/lesson/${l.id}`, `Lesson ${l.id}`], "Talk with Sora") },
    conversation({ key: `lesson-${l.id}`, scene, goals, maxTurns: 10 }));
}
