/** Who I am, as it stands in every title */
export const NAME = "Debayan Biswas";

/** How to reach me. Written only here; the resume reads its own from the PDF, and a test compares the two. */
export const EMAIL = "debayan.iitkgp@gmail.com",
  LINKEDIN = "https://www.linkedin.com/in/debayan-biswas",
  GITHUB = "https://github.com/pegasus7d";

/** An address as people write it: without https:// and www. */
export const plainAddress = (url: string) => url.replace(/^https:\/\/(www\.)?/, "");
