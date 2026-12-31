"use client";

import dynamic from "next/dynamic";
// The styles stay here, so they still travel inside the page. Only the code is split.
import "./story.css";

const FilmStory = dynamic(() => import("./FilmStory"));

/** The scroll story of one project. It brings GSAP, so the other project pages do not load it. */
export default function LazyFilmStory() {
  return <FilmStory />;
}
