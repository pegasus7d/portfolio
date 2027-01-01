"use client";

import { useEffect } from "react";
import { followReader } from "./follow";

/** Follows the reader on the home page, for the menu, the address and Back. See follow.ts. */
export default function HomeScrollBridge() {
  useEffect(() => followReader(), []);
  return null;
}
