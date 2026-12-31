import { siteUrl } from "@/lib/site";

/** Who I am, in the form search engines read */
export function getPersonSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Debayan Biswas",
    url: siteUrl,
    jobTitle: "Software Engineer",
    alumniOf: {
      "@type": "CollegeOrUniversity",
      name: "Indian Institute of Technology Kharagpur",
    },
    knowsAbout: [
      "AI Systems",
      "LLM Integrations",
      "REST API Design",
      "Distributed Systems",
      "PostgreSQL",
      "Java",
      "Go",
      "Redis",
      "Kubernetes",
      "DuckDB",
    ],
    sameAs: [
      "https://www.linkedin.com/in/debayan-biswas",
      "https://github.com/pegasus7d",
    ],
  };
}
