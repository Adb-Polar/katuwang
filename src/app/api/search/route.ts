import { catalogFailureResponse } from "@/lib/catalogError";
import { withQueue } from "@/lib/requestQueue";
import { NextRequest, NextResponse } from "next/server";
import { getActiveServerSession } from "@/lib/serverSession";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { browseClassesWhere } from "@/lib/classQueries";
import { getSubjects, resolveSubjectSlugs } from "@/lib/subjects";
import { getSetting } from "@/lib/settings";
import { tutorPoolWhere } from "@/lib/topicRequestVisibility";
import { portalPath } from "@/lib/portalPaths";
import { bucket, limitOr429 } from "@/lib/rateLimit";
import { tutorSearchClauses } from "@/lib/tutorSearch";
import { MAX_QUERY_LENGTH, PAGE_RESULTS_PER_GROUP, QUICK_RESULTS_PER_GROUP } from "@/lib/searchScopes";
import { statusDisplayLabel, subjectDisplayLabel } from "@/lib/displayLabels";


// Learners choose tutor or class; admins choose tutor, student or class. "all" and the
// single-field scopes remain for the tutor portal and older links.
const SEARCH_SCOPES = ["all", "tutor", "student", "class", "tutorCode", "subject", "topic", "classCode"] as const;
type SearchScope = (typeof SEARCH_SCOPES)[number];

/**
 * The `OR` clauses for a class query under a given scope, or `null` when this
 * scope should not return classes at all (e.g. "tutorCode").
 */
function classOrFor(
  scope: SearchScope,
  q: string,
  subjectSlugs: string[],
): Prisma.TutorClassWhereInput[] | null {
  const bySubject: Prisma.TutorClassWhereInput[] = [
    { subject: { contains: q } },
    ...(subjectSlugs.length ? [{ subject: { in: subjectSlugs } }] : []),
  ];
  switch (scope) {
    case "tutor":
    case "student":
    case "tutorCode":
      return null;
    case "class":
      return [{ code: { contains: q } }, ...bySubject];
    case "classCode":
      return [{ code: { contains: q } }];
    case "subject":
      return bySubject;
    case "topic":
      return [{ topics: { some: { topic: { contains: q } } } }];
    default:
      return [
        { code: { contains: q } },
        ...bySubject,
        { topics: { some: { topic: { contains: q } } } },
      ];
  }
}

export interface SearchItem {
  id: string;
  title: string;
  subtitle?: string;
  href: string;
}
export interface SearchGroup {
  kind: "class" | "tutor" | "topic";
  label: string;
  items: SearchItem[];
}

// ─── GET: cross-cutting quick search for the top-bar box ───────────────────
// Role-aware. Learners get browsable classes + verified tutors + topics; tutors
// get their own classes + topics; admins get all classes + accounts + topics.
async function handleGet(req: NextRequest) {
  try {
    const session = await getActiveServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const limited = limitOr429([bucket(`search:user:${session.user.id}`, "SEARCH")]);
    if (limited) return limited;

    const params = new URL(req.url).searchParams;
    const q = (params.get("q") || "").trim();
    if (q.length < 2) return NextResponse.json({ groups: [] });
    if (q.length > MAX_QUERY_LENGTH) {
      return NextResponse.json({ error: `Search terms cannot exceed ${MAX_QUERY_LENGTH} characters.` }, { status: 400 });
    }

    // The top-bar dropdown takes the default; the results page asks for more.
    const limitParam = Number.parseInt(params.get("limit") ?? "", 10);
    const perGroup = Number.isNaN(limitParam)
      ? QUICK_RESULTS_PER_GROUP
      : Math.min(Math.max(limitParam, 1), PAGE_RESULTS_PER_GROUP);

    const scopeParam = params.get("scope") as SearchScope | null;
    const scope: SearchScope =
      scopeParam && SEARCH_SCOPES.includes(scopeParam) ? scopeParam : "all";

    const searchesPeople = scope === "tutor" || scope === "student" || scope === "tutorCode";
    const subjectSlugs = searchesPeople ? [] : await resolveSubjectSlugs(q);
    const classOr = classOrFor(scope, q, subjectSlugs);
    const wantTopics = scope === "all" || scope === "topic";
    const wantTutors = scope === "all" || scope === "tutor" || scope === "tutorCode";

    const role = session.user.role;
    const groups: SearchGroup[] = [];

    // ── Topics (all roles) ──
    const topicMatches: SearchItem[] = [];
    const catalog = wantTopics ? await getSubjects() : [];
    const ql = q.toLowerCase();
    for (const s of catalog) {
      for (const t of s.topics) {
        if (t.name.toLowerCase().includes(ql)) {
          topicMatches.push({
            id: `${s.slug}:${t.name}`,
            title: t.name,
            subtitle: s.name,
            href: portalPath(role, `/classes?q=${encodeURIComponent(t.name)}`),
          });
        }
        if (topicMatches.length >= perGroup) break;
      }
      if (topicMatches.length >= perGroup) break;
    }

    if (role === "STUDENT_LEARNER") {
      // When the platform reveals tutor names, learners can also search by name
      // and see the real name in results instead of just the anonymous ID.
      const showRealNames = await getSetting("showTutorRealNames");
      // Names follow the platform visibility setting. Match each word against
      // either name field so a full name works as well as a first/last name.
      const tutorOr = tutorSearchClauses(q, scope !== "tutorCode" && showRealNames);
      const [classes, tutors] = await Promise.all([
        classOr
          ? prisma.tutorClass.findMany({
              where: {
                AND: [
                  browseClassesWhere(session.user.id),
                  { OR: classOr },
                ],
              },
              select: {
                id: true,
                code: true,
                subject: true,
                topics: { select: { topic: true }, take: 3 },
              },
              take: perGroup,
              orderBy: { createdAt: "desc" },
            })
          : Promise.resolve([]),
        wantTutors
          ? prisma.user.findMany({
              where: {
                role: "STUDENT_TUTOR",
                status: "ACTIVE",
                tutorProfile: { topicCertifications: { some: { status: "CERTIFIED" } } },
                OR: tutorOr,
              },
              select: { id: true, anonymousId: true, firstName: true, lastName: true },
              take: perGroup,
              orderBy: { anonymousId: "asc" },
            })
          : Promise.resolve([]),
      ]);

      if (classes.length)
        groups.push({
          kind: "class",
          label: "Classes",
          items: classes.map((c) => ({
            id: c.id,
            title: `${c.code} · ${subjectDisplayLabel(c.subject)}`,
            subtitle: c.topics.map((t) => t.topic).join(", "),
            href: `/learner/classes/${c.id}`,
          })),
        });
      if (tutors.length)
        groups.push({
          kind: "tutor",
          label: "Tutors",
          items: tutors.map((t) => {
            const name = `${t.firstName} ${t.lastName}`.trim();
            return {
              id: t.id,
              title: showRealNames && name ? name : t.anonymousId,
              subtitle: showRealNames && name ? t.anonymousId : undefined,
              href: `/learner/tutors/${t.id}`,
            };
          }),
        });
    } else if (role === "STUDENT_TUTOR") {
      const tutorProfile = await prisma.tutorProfile.findUnique({
        where: { userId: session.user.id },
        select: {
          id: true,
          topicCertifications: {
            where: { status: "CERTIFIED" },
            select: { subject: true, topic: true },
          },
        },
      });

      const wantRequests = scope === "all" || scope === "subject" || scope === "topic";
      const [classes, requests] = await Promise.all([
        classOr
          ? prisma.tutorClass.findMany({
              where: { tutorProfile: { userId: session.user.id }, OR: classOr },
              select: { id: true, code: true, subject: true, status: true },
              take: perGroup,
              orderBy: { createdAt: "desc" },
            })
          : Promise.resolve([]),
        tutorProfile && wantRequests
          ? prisma.topicRequest.findMany({
              where: {
                AND: [
                  tutorPoolWhere(tutorProfile.id, tutorProfile.topicCertifications),
                  {
                    OR:
                      scope === "subject"
                        ? [{ subject: { contains: q } }]
                        : scope === "topic"
                        ? [{ topics: { some: { topic: { contains: q } } } }]
                        : [
                            { subject: { contains: q } },
                            { topics: { some: { topic: { contains: q } } } },
                          ],
                  },
                ],
              },
              select: {
                id: true,
                subject: true,
                topics: { select: { topic: true }, take: 3 },
                directedTutorProfileId: true,
              },
              take: perGroup,
              orderBy: { createdAt: "asc" },
            })
          : Promise.resolve([]),
      ]);

      if (classes.length)
        groups.push({
          kind: "class",
          label: "Your classes",
          items: classes.map((c) => ({
            id: c.id,
            title: `${c.code} · ${subjectDisplayLabel(c.subject)}`,
            subtitle: statusDisplayLabel(c.status),
            href: `/tutor/classes/${c.id}`,
          })),
        });

      if (requests.length)
        groups.push({
          kind: "topic",
          label: "Class requests",
          items: requests.map((r) => ({
            id: r.id,
            title: `${subjectDisplayLabel(r.subject)} · ${r.topics.map((t) => t.topic).join(", ")}`,
            subtitle:
              r.directedTutorProfileId === tutorProfile?.id ? "Directed to you" : "Public request",
            href: `/tutor/requests/${r.id}/accept`,
          })),
        });
    } else {
      // ADMIN — "class" also matches topics; "tutor" / "student" search that role's accounts.
      const adminClassOr = scope === "class" ? classOrFor("all", q, subjectSlugs) : classOr;
      const accountRole =
        scope === "tutor" ? "STUDENT_TUTOR" : scope === "student" ? "STUDENT_LEARNER" : null;
      const wantAccounts = accountRole !== null || scope === "all" || scope === "tutorCode";
      const [classes, users] = await Promise.all([
        adminClassOr
          ? prisma.tutorClass.findMany({
              where: { OR: adminClassOr },
              select: { id: true, code: true, subject: true, status: true },
              take: perGroup,
              orderBy: { createdAt: "desc" },
            })
          : Promise.resolve([]),
        wantAccounts
          ? prisma.user.findMany({
              where: {
                role: accountRole ?? { notIn: ["ADMIN", "SUPER_ADMIN"] },
                OR:
                  scope === "tutorCode"
                    ? [{ anonymousId: { contains: q } }]
                    : [
                        { anonymousId: { contains: q } },
                        { firstName: { contains: q } },
                        { lastName: { contains: q } },
                        { email: { contains: q } },
                      ],
              },
              select: { id: true, anonymousId: true, role: true, firstName: true, lastName: true },
              take: perGroup,
              orderBy: { anonymousId: "asc" },
            })
          : Promise.resolve([]),
      ]);
      if (classes.length)
        groups.push({
          kind: "class",
          label: "Classes",
          items: classes.map((c) => ({
            id: c.id,
            title: `${c.code} · ${subjectDisplayLabel(c.subject)}`,
            subtitle: statusDisplayLabel(c.status),
            href: `/admin/classes?q=${encodeURIComponent(c.code)}`,
          })),
        });
      if (users.length)
        groups.push({
          kind: "tutor",
          label: scope === "tutor" ? "Tutors" : scope === "student" ? "Students" : "Accounts",
          items: users.map((u) => ({
            id: u.id,
            title: u.anonymousId,
            subtitle: `${u.firstName} ${u.lastName}`.trim(),
            href: `/admin/users/${u.id}`,
          })),
        });
    }

    if (topicMatches.length) groups.push({ kind: "topic", label: "Topics", items: topicMatches });

    return NextResponse.json({ groups });
  } catch (error) {
    const catalogFailure = catalogFailureResponse(error);
    if (catalogFailure) return catalogFailure;
    console.error("Error running search:", error);
    return NextResponse.json({ error: "An unexpected error occurred." }, { status: 500 });
  }
}

export const GET = withQueue("read", handleGet);
