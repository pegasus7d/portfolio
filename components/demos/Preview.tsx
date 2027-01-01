import "./preview.css";

/** Each app once: logo, centre, and size. Nearer ones are larger. */
const PLUGS: [string, number, number, number][] = [
  ["bigquery", 58, 92, 36],
  ["slack", 100, 38, 48],
  ["quickbooks", 138, 100, 36],
  ["shopify-2", 178, 44, 56],
  ["salesforce-2", 238, 88, 40],
  ["googleads-2", 278, 34, 48],
  ["snowflake-2", 318, 98, 36],
  ["zendesk-2", 364, 50, 44],
];
const HUB = { x: 210, y: 176 };

/** The project card's picture for the switchboard: different apps, one question */
function Apps() {
  return (
    <div className="pv">
      <svg viewBox="0 0 420 240" preserveAspectRatio="xMidYMid meet" className="pv-board">
        {PLUGS.map(([logo, x, y, size], i) => {
          const end = HUB.x + (i - (PLUGS.length - 1) / 2) * 20;
          const d = `M${x} ${y + size / 2}C${x} ${y + 72} ${end} ${HUB.y - 48} ${end} ${HUB.y}`;
          return (
            <g key={logo}>
              <path d={d} className="pv-cable" />
              <path d={d} className="pv-data" style={{ animationDelay: `${i * -0.7}s` }} />
            </g>
          );
        })}
        {PLUGS.map(([logo, x, y, size]) => (
          <g key={logo}>
            <rect x={x - size / 2} y={y - size / 2} width={size} height={size} rx={size * 0.3} fill="var(--paper)" />
            <image
              href={`/icons/apps/${logo}.svg`}
              x={x - size / 4}
              y={y - size / 4}
              width={size / 2}
              height={size / 2}
            />
          </g>
        ))}
        <rect x={74} y={HUB.y} width={272} height={44} rx={16} className="pv-hub" />
        <text x={HUB.x} y={HUB.y + 27} textAnchor="middle" className="pv-ask">
          Did the ads pay for themselves?
        </text>
      </svg>
    </div>
  );
}

const ODD: Record<number, string> = { 6: "warn", 13: "fail", 21: "warn", 34: "fail", 41: "warn" };

/** The project card's picture for the tests: a wall of answers being marked */
function Tests() {
  return (
    <div className="pv pv-tests">
      {Array.from({ length: 50 }, (_, i) => (
        <i
          key={i}
          data-v={ODD[i] ?? "pass"}
          style={{ animationDelay: `${(i % 10) * 0.22 + Math.floor(i / 10) * 0.09}s` }}
        />
      ))}
    </div>
  );
}

/** The project card's picture for the workspace: a question, its answer, and a person's yes */
function Shop() {
  return (
    <div className="pv pv-shop">
      <div>
        <p>Which regulars have not ordered this month?</p>
        <div className="pv-say">
          <span>Six regulars. Shall I write to them?</span>
          <div>
            {[72, 63, 57, 51, 45, 36].map((h, i) => (
              <i key={h} style={{ height: `${h * 1.3}%`, animationDelay: `${0.9 + i * 0.08}s` }} />
            ))}
          </div>
        </div>
        <b>Approve</b>
      </div>
    </div>
  );
}

export const PREVIEWS = { cimba: Shop, integrations: Apps, "ask-cimba-tests": Tests } as Record<
  string,
  () => React.ReactNode
>;
