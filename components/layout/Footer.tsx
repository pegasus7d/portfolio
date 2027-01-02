import Link from "next/link";
import { Mail } from "lucide-react";
import type { ComponentType, SVGProps } from "react";
import { GithubIcon, LinkedinIcon } from "@/components/icons";
import { EMAIL, GITHUB, LINKEDIN, NAME } from "@/lib/address";
import "./footer.css";

const SOCIAL_LINKS: {
  label: string;
  href: string;
  icon: ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;
}[] = [
  {
    label: "LinkedIn",
    href: LINKEDIN,
    icon: LinkedinIcon,
  },
  {
    label: "GitHub",
    href: GITHUB,
    icon: GithubIcon,
  },
  {
    label: "Email",
    href: `mailto:${EMAIL}`,
    icon: Mail,
  },
];

export default function Footer() {
  return (
    <footer className="footer">
      <div className="page footer-row">
        <div className="footer-name">
          {/* own words: the name of the site leads home, as on every site */}
          <Link href="/">Debayan.dev</Link>
          <span>/</span>
          <p>{`© 2027 ${NAME}`}</p>
        </div>

        <ul className="footer-links">
          {SOCIAL_LINKS.map((link) => {
            const Icon = link.icon;
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  {...(link.href.startsWith("mailto:") ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                  aria-label={link.label}
                >
                  <Icon size={14} />
                  <span>{link.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </footer>
  );
}
