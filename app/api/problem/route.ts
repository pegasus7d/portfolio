import { createHash, randomUUID } from "node:crypto";
import { isGroup } from "@/lib/contract";

/**
 * Writes problems from visitors' browsers to the server log, one line each. Look for "[problem]" in the Vercel logs.
 * The sender is lib/report.ts. Anyone can call an address on the internet, so nothing that arrives here is trusted.
 */
const MOST_BYTES = 1000,
  MINUTE = 60_000,
  PER_VISITOR = 5,
  PER_MINUTE = 60;

/**
 * Who sent how many this minute. An address is needed to count, but it is never kept or logged: only a scrambled
 * form of it, with a secret that changes every minute. Each copy of the server counts for itself.
 */
let minute = { began: 0, secret: "", total: 0, visitors: new Map<string, number>() };

function tooMany(request: Request) {
  if (Date.now() - minute.began > MINUTE)
    minute = { began: Date.now(), secret: randomUUID(), total: 0, visitors: new Map() };
  const visitor = createHash("sha256")
    .update(minute.secret + (request.headers.get("x-forwarded-for") ?? ""))
    .digest("base64");
  const sent = (minute.visitors.get(visitor) ?? 0) + 1;
  if (sent > PER_VISITOR || minute.total >= PER_MINUTE) return true;
  minute.visitors.set(visitor, sent);
  minute.total++;
  return false;
}

/** Browsers always say which site a report comes from, and a page cannot change that */
function fromOurSite(request: Request) {
  const origin = request.headers.get("origin");
  return origin !== null && URL.canParse(origin) && new URL(origin).host === request.headers.get("host");
}

/** The text of the request, or null as soon as it is too long */
async function shortText(request: Request) {
  const reader = request.body?.getReader(),
    parts: Uint8Array[] = [];
  let size = 0;
  for (let next = await reader?.read(); next?.value; next = await reader?.read()) {
    size += next.value.length;
    if (size > MOST_BYTES) {
      await reader?.cancel();
      return null;
    }
    parts.push(next.value);
  }
  return Buffer.concat(parts).toString("utf8");
}

/** Only the four things we know, each short, without what follows a "?" and without e-mail addresses */
function tidy(text: string) {
  let sent: unknown;
  try {
    sent = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isGroup(sent)) return null;
  const { what, where, page, phone } = sent;
  if (
    typeof what !== "string" ||
    !what ||
    typeof where !== "string" ||
    typeof page !== "string" ||
    !/^\/[\w/.%-]*$/.test(page)
  )
    return null;
  return {
    what: what
      .replace(/\?\S*/g, "")
      .replace(/\S+@\S+/g, "[e-mail]")
      .slice(0, 200),
    where: /^[\w./~-]+\.js:\d+:\d+$/.test(where) ? where.slice(-100) : "",
    page: page.slice(0, 100),
    phone: phone === true,
  };
}

const answer = (status: number) => new Response(null, { status });

export async function POST(request: Request) {
  if (!fromOurSite(request)) return answer(403);
  if (tooMany(request)) return answer(429);
  const text = await shortText(request);
  if (text === null) return answer(413);
  const problem = tidy(text);
  if (!problem) return answer(400);
  // As JSON it stays on one line, whatever is in it
  console.error("[problem]", JSON.stringify(problem));
  return answer(204);
}
