"use client";

import { useState, type ComponentProps } from "react";
import SkillSky from "@/components/play/SkillSky";
import SkillHarbour from "./SkillHarbour";

/** Local only: switch between the harbour and the star map to compare them */
export default function CompareSkills(props: ComponentProps<typeof SkillHarbour>) {
  const [old, setOld] = useState(false);
  return (
    <>
      <button type="button" className="btn-secondary mt-4" onClick={() => setOld(!old)}>{old ? "Compare: show the new harbour" : "Compare: show the old star map"}</button>
      {old ? <SkillSky {...props} /> : <SkillHarbour {...props} />}
    </>
  );
}
