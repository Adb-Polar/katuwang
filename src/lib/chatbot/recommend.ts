
import { prisma } from "@/lib/prisma";
import { getSetting } from "@/lib/settings";
import { browsableOrEnrolledWhere, learnerClassInclude, toLearnerClassDTO } from "@/lib/classQueries";
import { rankMatches, upcomingScheduledSessions, type ClassForMatching } from "@/lib/matching";
import { getSubjects } from "@/lib/subjects";
import { availableInGrade } from "@/lib/catalogGrades";
import { firstSessionClash, learnerEnrolledSessions } from "@/lib/classSessions";
import type { ChatContext, RecommendationCard } from "@/lib/chatbot/types";

// ─── Recommendation intent: parse a message + rank live classes ───────────

// Extra words learners use for a subject, keyed by current catalog slugs. Subject
// names and topic names come from the live catalog, so this only needs the
// nicknames and broad terms; an alias for a slug that isn't in the catalog is
// ignored. Whole-word matching only ("ict" never matches inside "predict").
const SUBJECT_ALIASES: Record<string, string[]> = {
  MATH: ["math", "maths", "mathematics", "algebra", "geometry", "arithmetic", "fractions", "equations"],
  SCIENCE: ["science", "biology", "chemistry", "physics", "bio", "chem"],
  ENGLISH: ["english", "grammar", "essay", "writing", "reading", "vocabulary", "literature"],
  FILIPINO: ["filipino", "balarila", "gramatika", "panitikan", "sanaysay", "pagbasa", "pagsulat", "wika"],
  JHS_ARALING_PANLIPUNAN: ["ap", "araling panlipunan", "history", "kasaysayan", "ekonomiks", "economics", "geography", "heograpiya", "civics"],
  JHS_EDUKASYON_PAGPAPAKATAO: ["esp", "values", "pagpapakatao"],
  TLE: ["tle", "livelihood", "cookery", "ict", "agriculture"],
  MUSIC: ["music"],
  ARTS: ["art", "arts"],
  PHYSICAL_EDUCATION: ["pe", "sports"],
  HEALTH: ["health"],
  SSHS_GENERAL_MATHEMATICS: ["gen math", "general math", "genmath"],
  SSHS_PRE_CALCULUS: ["precalculus", "precal"],
  SSHS_BASIC_CALCULUS: ["calculus"],
  SSHS_BIOLOGY_1: ["biology", "bio"],
  SSHS_BIOLOGY_3: ["biology", "bio"],
  SSHS_CHEMISTRY_1: ["chemistry", "chem"],
  SSHS_CHEMISTRY_3: ["chemistry", "chem"],
  SSHS_PHYSICS_1: ["physics"],
  SSHS_PHYSICS_3: ["physics"],
  SSHS_RESEARCH_1: ["research"],
  SSHS_RESEARCH_2: ["research"],
  SSHS_ENTREPRENEURSHIP: ["entrepreneurship", "business"],
  SSHS_COMPUTER_SYSTEMS: ["computer", "css", "ict"],
};

/** Slugs with aliases — exported so a test can catch aliases for subjects no longer in the catalog. */
export const SUBJECT_ALIAS_SLUGS = Object.keys(SUBJECT_ALIASES);

// Topic "head words" too common to identify a subject on their own.
const GENERIC_HEADS = new Set(["introduction", "basic", "basics", "fundamentals", "general", "principles", "types", "understanding", "using", "applying"]);

// A subject named after the word beats a broader subject with a same-named
// topic ("chemistry" -> Chemistry 1, not General Science's "Chemistry" topic).
const SCORE = { subjectName: 4, topicName: 3, topicHead: 1, alias: 1 } as const;

/** Lowercase, drop punctuation, collapse spaces, pad with spaces for whole-phrase lookups. */
function padded(text: string): string {
  return ` ${text.toLowerCase().replace(/[^a-z0-9ñ]+/g, " ").trim()} `;
}

function hasPhrase(paddedText: string, phrase: string): boolean {
  const p = padded(phrase);
  return p.trim().length > 0 && paddedText.includes(p);
}

/** "Chemistry 3" -> "chemistry"; names without a trailing number are unchanged. */
function nameWithoutNumber(name: string): string {
  return name.replace(/\s+\d+$/, "");
}

function topicHead(topic: string): string | null {
  const head = topic.toLowerCase().split(/[\s&(,:-]/)[0];
  return head.length >= 4 && !GENERIC_HEADS.has(head) ? head : null;
}

export interface ExtractedCriteria {
  subject: string | null;
  topics: string[];
}

/**
 * Best-effort subject + topic extraction from a free-text message. When the
 * learner's grade is known, subjects offered in that grade win over others
 * ("chemistry" from a Grade 12 learner -> Chemistry 3, from a Grade 9 learner -> Science).
 */
export async function extractCriteria(message: string, gradeLevel?: string | null): Promise<ExtractedCriteria> {
  const catalog = await getSubjects();
  const text = padded(message);

  const scored = catalog
    .map((entry) => {
      let score = 0;
      // Per word of the matched name, so "general mathematics" picks General
      // Mathematics over Mathematics, whose name it also contains.
      const matchedName = [entry.name, nameWithoutNumber(entry.name)].find((name) => hasPhrase(text, name));
      if (matchedName) score += SCORE.subjectName * padded(matchedName).trim().split(" ").length;
      score += (SUBJECT_ALIASES[entry.slug] ?? []).filter((alias) => hasPhrase(text, alias)).length * SCORE.alias;
      for (const topic of entry.topics) {
        if (hasPhrase(text, topic.name)) score += SCORE.topicName;
        else {
          const head = topicHead(topic.name);
          if (head && hasPhrase(text, head)) score += SCORE.topicHead;
        }
      }
      return { entry, score, inGrade: gradeLevel ? availableInGrade(entry.gradeLevels, gradeLevel) : true };
    })
    .filter((c) => c.score > 0);

  const pool = scored.some((c) => c.inGrade) ? scored.filter((c) => c.inGrade) : scored;
  const best = pool.reduce<(typeof pool)[number] | null>((top, c) => (!top || c.score > top.score ? c : top), null);
  if (!best) return { subject: null, topics: [] };

  const topics = best.entry.topics
    .map((topic) => topic.name)
    .filter((name) => {
      const head = topicHead(name);
      return hasPhrase(text, name) || (head !== null && hasPhrase(text, head));
    });

  return { subject: best.entry.slug, topics };
}

export interface RecommendationResult {
  cards: RecommendationCard[];
  fallbackToRequest: boolean;
  subject: string | null;
}

const MAX_CARDS = 3;

function reasonStrings(matchedTopics: string[], gradeMatch: string): string[] {
  const out: string[] = [];
  if (matchedTopics.length) out.push(`Covers ${matchedTopics.slice(0, 3).join(", ")}`);
  if (gradeMatch === "exact") out.push("Matches your grade level");
  else if (gradeMatch === "adjacent") out.push("Close to your grade level");
  return out;
}

/**
 * Rank the learner's browsable classes for a message. When a topic was named
 * we defer to the real matching engine; otherwise we surface the soonest
 * open classes in the subject. Empty result → suggest a topic request.
 */
export async function recommendClasses(
  ctx: ChatContext,
  criteria: ExtractedCriteria
): Promise<RecommendationResult> {
  const { subject } = criteria;
  if (!subject) return { cards: [], fallbackToRequest: true, subject: null };

  const [rows, showRealNames, enrolledSessions] = await Promise.all([
    prisma.tutorClass.findMany({
      where: { ...browsableOrEnrolledWhere(ctx.userId, ctx.gradeLevel), subject },
      include: learnerClassInclude(ctx.userId),
      orderBy: { createdAt: "desc" },
    }),
    getSetting("showTutorRealNames"),
    learnerEnrolledSessions(ctx.userId),
  ]);

  const now = new Date();
  const dtos = rows
    .map((r) => toLearnerClassDTO(r, showRealNames))
    .filter((c) => c.enrollments.length === 0 && !firstSessionClash(c.sessions, enrolledSessions));

  const forMatching: (ClassForMatching & { code: string; topicList: string[] })[] = dtos.map((c) => ({
    id: c.id,
    subject: c.subject,
    gradeLevel: c.gradeLevel,
    topics: c.topics,
    verifiedTopics: c.verifiedTopics,
    sessions: c.sessions,
    maxStudents: c.maxStudents,
    enrollmentCount: c._count.enrollments,
    status: c.status,
    published: c.published,
    code: c.code,
    topicList: c.topics,
  }));

  let cards: RecommendationCard[] = [];

  if (criteria.topics.length > 0) {
    cards = rankMatches({ subject, topics: criteria.topics, gradeLevel: ctx.gradeLevel }, forMatching, now)
      .slice(0, MAX_CARDS)
      .map((m) => ({
        id: m.class.id,
        title: `${m.class.code} · ${subject}`,
        subject,
        score: m.score,
        reasons: reasonStrings(m.reasons.matchedTopics, m.reasons.gradeMatch),
        href: `/learner/classes/${m.class.id}`,
      }));
  } else {
    // No topic named — list open classes in the subject, soonest first.
    cards = forMatching
      .filter(
        (c) =>
          c.status === "SCHEDULED" &&
          c.published &&
          c.enrollmentCount < c.maxStudents &&
          upcomingScheduledSessions(c, now).length > 0
      )
      .sort(
        (a, b) =>
          (upcomingScheduledSessions(a, now)[0]?.getTime() ?? Infinity) -
          (upcomingScheduledSessions(b, now)[0]?.getTime() ?? Infinity)
      )
      .slice(0, MAX_CARDS)
      .map((c) => ({
        id: c.id,
        title: `${c.code} · ${subject}`,
        subject,
        score: 0,
        reasons: [`Covers ${c.topicList.slice(0, 3).join(", ")}`].filter(Boolean),
        href: `/learner/classes/${c.id}`,
      }));
  }

  return { cards, fallbackToRequest: cards.length === 0, subject };
}
