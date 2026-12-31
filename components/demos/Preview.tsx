import { APPS } from "./apps";
import "./preview.css";

const LOGOS = APPS.filter((a) => a.logo && a.mine);

/** The project card's picture for the switchboard: apps drifting past, all feeding one line */
function Apps() {
  return (
    <div className="pv pv-apps">
      {[0, 1, 2].map((row) => (
        <div key={row} className="pv-row" data-back={row === 1 || undefined}>
          {[...LOGOS, ...LOGOS].map((a, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- small local SVG
            <span key={i}><img src={`/icons/apps/${LOGOS[(i + row * 5) % LOGOS.length].logo}.svg`} alt="" width={24} height={24} loading="lazy" /></span>
          ))}
        </div>
      ))}
    </div>
  );
}

const ODD: Record<number, string> = { 6: "warn", 13: "fail", 21: "warn", 34: "fail", 41: "warn" };

/** The project card's picture for the tests: a wall of answers being marked */
function Tests() {
  return (
    <div className="pv pv-tests">
      {Array.from({ length: 50 }, (_, i) => (
        <i key={i} data-v={ODD[i] ?? "pass"} style={{ animationDelay: `${(i % 10) * 0.22 + Math.floor(i / 10) * 0.09}s` }} />
      ))}
    </div>
  );
}

export const PREVIEWS = { integrations: Apps, "ask-cimba-tests": Tests } as Record<string, () => React.ReactNode>;
