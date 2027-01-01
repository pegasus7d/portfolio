"use client";

import dynamic from "next/dynamic";
import { Mail } from "lucide-react";
import type { ComponentType, SVGProps } from "react";
import Button from "@/components/ui/Button";
import type { Filled } from "@/lib/list";
import { GithubIcon, LinkedinIcon } from "@/components/icons";
import Lit from "@/components/world/Lit";
import { useWorldMode } from "@/components/world/useWorldMode";
import Chest from "@/components/resume/Chest";
import Safe from "@/components/ui/Safe";
import { EMAIL, GITHUB, LINKEDIN, plainAddress } from "@/lib/address";
import "@/components/world/boxes.css";
import "@/components/world/scene.css";
import "./contact.css";

const FlatScene = dynamic(() => import("@/components/lighthouse/FlatScene"), { ssr: false });

interface ContactLink {
  label: string;
  href: string;
  display: string;
  icon: ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;
}

const LINKS: Filled<ContactLink> = [
  {
    label: "Email",
    href: `mailto:${EMAIL}`,
    display: EMAIL,
    icon: Mail,
  },
  {
    label: "LinkedIn",
    href: LINKEDIN,
    display: plainAddress(LINKEDIN),
    icon: LinkedinIcon,
  },
  {
    label: "GitHub",
    href: GITHUB,
    display: plainAddress(GITHUB),
    icon: GithubIcon,
  },
];

const [WRITE, ...PROFILES] = LINKS;

/** The page ends where it began: the same lighthouse, now at sunrise. */
export default function Contact() {
  const flat = useWorldMode() === "flat";
  return (
    <section id="contact" className="contact">
      <Safe>
        <Chest />
      </Safe>
      {flat && (
        <Safe>
          <FlatScene dawn={1} />
        </Safe>
      )}
      <div className="scene">
        <div className="box contact-box">
          <Lit />
          <h2>Shall we talk?</h2>

          <p>Would love to chat about AI systems, APIs and integrations.</p>

          <div className="contact-mail">
            <Button look="main" href={WRITE.href}>
              <Mail size={16} />
              Email me
            </Button>
            <p>{WRITE.display}</p>
          </div>

          <div className="contact-others">
            {PROFILES.map((link) => {
              const Icon = link.icon;
              return (
                <a
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="contact-link pressable group"
                >
                  <Icon size={20} />
                  <span>
                    <b>{link.label}</b>
                    <small>{link.display}</small>
                  </span>
                  <span className="card-arrow" aria-hidden="true">
                    &rarr;
                  </span>
                </a>
              );
            })}
          </div>
        </div>
        <i data-view="" aria-hidden="true" />
      </div>
    </section>
  );
}
