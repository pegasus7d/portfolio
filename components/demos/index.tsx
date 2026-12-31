import type { ComponentType } from "react";
import Cockpit from "./Cockpit";
import Compile from "./Compile";
import Encode from "./Encode";
import Guided from "./Guided";
import { isTour } from "./tours";
import Judge from "./Judge";
import Rerun from "./Rerun";
import Switchboard from "./Switchboard";
import Week from "./Week";
import Workspace from "./Workspace";

const DEMOS: Partial<Record<string, ComponentType>> = {
  cimba: Workspace,
  integrations: Switchboard,
  "ask-cimba-tests": Judge,
  "usage-insights": Week,
  intentflow: Compile,
  "command-center": Cockpit,
  "distributed-encode": Encode,
  "ai-video-studio": Rerun,
};

/** Something the visitor can use, for the projects that have one */
export default function Demo({ slug }: { slug: string }) {
  const Play = DEMOS[slug];
  return Play && isTour(slug) ? <Guided tour={slug}><Play /></Guided> : null;
}
