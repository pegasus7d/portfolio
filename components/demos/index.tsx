import type { ComponentType } from "react";
import Compile from "./Compile";
import Judge from "./Judge";
import Switchboard from "./Switchboard";
import Week from "./Week";
import Workspace from "./Workspace";
import "./demos.css";

const DEMOS: Record<string, ComponentType> = {
  cimba: Workspace,
  integrations: Switchboard,
  "ask-cimba-tests": Judge,
  "usage-insights": Week,
  intentflow: Compile,
};

/** Something the visitor can use, for the projects that have one */
export default function Demo({ slug }: { slug: string }) {
  const Play = DEMOS[slug];
  return Play ? <Play /> : null;
}
