// needs the browser: on the server the two are not kept apart, and every project page grew by 44 KB of GSAP (tried on 1 Jan 2027)
"use client";

import dynamic from "next/dynamic";
import { again } from "@/components/ui/again";
import Safe from "@/components/ui/Safe";
// The styles stay here, so they still travel inside the page. Only the code is split.
import "./story.css";

const FilmStory = dynamic(() => again(() => import("./FilmStory")));

/** The scroll story of one project. It brings GSAP, so the other project pages do not load it. */
export default function LazyFilmStory() {
  return (
    <Safe room="film-story" say="The story of this film stopped working">
      <FilmStory />
    </Safe>
  );
}
