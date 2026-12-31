import Link from "next/link";
import { Mail } from "lucide-react";
import { GithubIcon, LinkedinIcon } from "@/components/icons";
import type { ComponentType, SVGProps } from "react";

const SOCIAL_LINKS: { label: string; href: string; icon: ComponentType<SVGProps<SVGSVGElement> & { size?: number }> }[] = [
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/debayan-biswas",
    icon: LinkedinIcon,
  },
  {
    label: "GitHub",
    href: "https://github.com/pegasus7d",
    icon: GithubIcon,
  },
  {
    label: "Email",
    href: "mailto:debayan.iitkgp@gmail.com",
    icon: Mail,
  },
];

export default function Footer() {
  return (
    <footer className="relative">
      <div className="mx-auto flex w-full min-w-0 max-w-5xl flex-col items-center gap-6 px-4 py-10 sm:flex-row sm:justify-between sm:px-6">
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="group text-sm font-semibold text-[var(--text-muted)] transition-colors duration-200 hover:text-[var(--text-primary)]"
          >
            <span className="inline-block text-foreground">
              Debayan.dev
            </span>
          </Link>
          <span className="text-xs text-[rgba(42,42,42,0.8)]">/</span>
          <p className="text-xs text-[var(--text-muted)]">
            &copy; 2025 Debayan Biswas
          </p>
        </div>

        <ul className="flex items-center gap-1">
          {SOCIAL_LINKS.map((link) => {
            const Icon = link.icon;
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  {...(link.href.startsWith("mailto:") ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                  aria-label={link.label}
                  className="group flex items-center gap-2 rounded-lg px-4 py-2 text-[var(--text-muted)] transition-colors duration-200 hover:text-[var(--text-primary)] hover:bg-[rgba(30,30,30,0.4)]"
                >
                  <Icon
                    size={14}
                    className="shrink-0"
                  />
                  <span className="hidden text-xs transition-colors duration-300 group-hover:text-[var(--text-primary)] sm:inline">
                    {link.label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </footer>
  );
}
