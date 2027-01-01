/** One measured result: numbers for the bars, words for the reader */
export interface ProofItem {
  label: string;
  before: number;
  after: number;
  from: string;
  to: string;
  /** What the numbers are: a time if nothing is said, a share of a hundred, how many there are, or waste, where less is better. Each has its own picture. */
  shows?: "time" | "share" | "count" | "waste" | undefined;
}

/** One sentence of a project's three-part story */
export type StoryLine = string;

export interface ProjectMeta {
  title: string;
  slug: string;
  summary: string;
  /** One-line result shown on the project card */
  outcome?: string;
  /** Public repository, linked from the case study */
  repo?: string;
  /** The system as ordered steps, drawn on the case study */
  diagram?: { name: string; note: string }[][];
  /** Problem, idea and result, one sentence each */
  story?: StoryLine[];
  /** What it is good for, said for someone who does not write code */
  why?: string;
  /** Results that can be compared before and after */
  proof?: ProofItem[];
  /** A film the project made, shown on the case study */
  video?: { src: string; poster: string; caption: string };
  stack: string[];
  date: string;
  status: "active" | "archived";
  cover?: string;
  featured?: boolean;
}

export interface Project extends ProjectMeta {
  html: string;
}

export interface PostMeta {
  title: string;
  slug: string;
  date: string;
  tags: string[];
  summary: string;
  /** The post in a few plain sentences, each with the detail behind it */
  ideas?: { say: string; more: string }[];
  draft?: boolean;
}

export interface Post extends PostMeta {
  html: string;
}
