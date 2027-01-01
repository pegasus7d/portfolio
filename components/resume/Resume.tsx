"use client";

import dynamic from "next/dynamic";
import { createPortal } from "react-dom";
import { tell } from "@/components/world/orders";
import { useResume } from "@/components/world/useWorldMode";

const ResumeSheet = dynamic(() => import("./ResumeSheet"), { ssr: false });
const shut = () => tell({ resume: { state: "shut", loaded: true }, chest: { open: false, found: true } });

/**
 * The one resume of the site. It belongs to no link, so two links cannot open two of them, and it stays open when the
 * link that opened it goes away, like the chest when the graphics chip gives out.
 */
export default function Resume() {
  const { state, loaded } = useResume();
  return loaded ? createPortal(<ResumeSheet open={state === "open"} onClosed={shut} />, document.body) : null;
}
