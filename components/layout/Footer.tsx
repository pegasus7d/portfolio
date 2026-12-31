import Link from "next/link";
import { Mail } from "lucide-react";
import type { ComponentType, SVGProps } from "react";
import { GithubIcon, LinkedinIcon } from "@/components/icons";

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
            className="group flex items-center text-sm font-semibold text-[var(--text-soft)] transition-colors duration-fast hover:text-primary"
          >
            <span className="inline-block text-primary">
              Debayan.dev
            </span>
          </Link>
          <span className="text-xs text-fill-strong">/</span>
          <p className="text-xs text-[var(--text-soft)]">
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
                  className="group flex items-center gap-2 rounded-small px-4 py-2 text-[var(--text-soft)] transition-colors duration-fast hover:text-primary hover:bg-fill"
                >
                  <Icon
                    size={14}
                    className="shrink-0"
                  />
                  <span className="hidden text-xs transition-colors duration-normal group-hover:text-primary sm:inline">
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
