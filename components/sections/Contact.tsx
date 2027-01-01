"use client";

import dynamic from "next/dynamic";
import { Mail } from "lucide-react";
import type { ComponentType, SVGProps } from "react";
import type { Filled } from "@/lib/list";
import { GithubIcon, LinkedinIcon } from "@/components/icons";
import Lit from "@/components/world/Lit";
import { useWorldMode } from "@/components/world/useWorldMode";
import Chest from "@/components/resume/Chest";
import Safe from "@/components/ui/Safe";
import "@/components/world/boxes.css";
import "@/components/world/scene.css";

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
    href: "mailto:debayan.iitkgp@gmail.com",
    display: "debayan.iitkgp@gmail.com",
    icon: Mail,
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/debayan-biswas",
    display: "linkedin.com/in/debayan-biswas",
    icon: LinkedinIcon,
  },
  {
    label: "GitHub",
    href: "https://github.com/pegasus7d",
    display: "github.com/pegasus7d",
    icon: GithubIcon,
  },
];

const [EMAIL, ...PROFILES] = LINKS;

/** The page ends where it began: the same lighthouse, now at sunrise. */
export default function Contact() {
  const flat = useWorldMode() === "flat";
  return (
    <section
      id="contact"
      className="relative flex min-h-[150svh] items-start overflow-hidden px-4 py-24 sm:px-6 md:min-h-[100svh] md:items-center"
    >
      <Safe>
        <Chest />
      </Safe>
      {flat && (
        <Safe>
          <FlatScene dawn={1} />
        </Safe>
      )}
      <div className="scene relative mx-auto w-full max-w-5xl">
        <div className="box max-w-md px-6 py-10 sm:px-10">
          <Lit />
          <h2 className="relative z-10 inline-block text-3xl font-bold sm:text-4xl">Shall we talk?</h2>

          <p className="relative z-10 mt-4 text-primary/75">
            Would love to chat about AI systems, APIs and integrations.
          </p>

          <div className="relative z-10 mt-8">
            <a href={EMAIL.href} className="btn-primary w-full justify-center sm:w-auto">
              <Mail size={16} />
              Email me
            </a>
            <p className="mt-2 text-sm text-primary/70">{EMAIL.display}</p>
          </div>

          <div className="relative z-10 mt-8 grid gap-2">
            {PROFILES.map((link) => {
              const Icon = link.icon;
              return (
                <a
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="contact-link pressable group flex items-center gap-4 rounded-box bg-fill p-4 text-left text-sm"
                >
                  <Icon size={20} className="shrink-0 text-primary/80" />
                  <span className="min-w-0">
                    <span className="block font-semibold">{link.label}</span>
                    <span className="block truncate text-xs text-primary/70">{link.display}</span>
                  </span>
                  <span className="card-arrow ml-auto text-primary/75" aria-hidden="true">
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
