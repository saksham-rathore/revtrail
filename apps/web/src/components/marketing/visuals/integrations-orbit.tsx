"use client";

import { useRef } from "react";
import {
  type SimpleIcon,
  siAstro,
  siClaude,
  siCursor,
  siNextdotjs,
  siReact,
  siSvelte,
  siVuedotjs,
  siWordpress,
} from "simple-icons";
import { OrbitingCircles } from "@/components/ui/orbiting-circles";
import { TrailMark, useVisualMotion, type VisualProps, VisualRoot } from "./shared";

const outerIntegrations = [
  { name: "Next.js", icon: siNextdotjs },
  { name: "React", icon: siReact },
  { name: "Vue", icon: siVuedotjs },
  { name: "Astro", icon: siAstro },
  { name: "Svelte", icon: siSvelte },
];

const innerIntegrations = [
  { name: "WordPress", icon: siWordpress },
  { name: "Claude", icon: siClaude },
  { name: "Cursor", icon: siCursor },
  { name: "Dodo Payments", wordmark: "Dodo" },
];

function IntegrationTile({
  name,
  icon,
  wordmark,
}: {
  name: string;
  icon?: SimpleIcon;
  wordmark?: string;
}) {
  return (
    <button
      type="button"
      title={name}
      aria-label={name}
      className="flex h-full w-full items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-800 shadow-[0_5px_16px_-11px_rgba(15,23,42,.42)] transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-[0_9px_20px_-12px_rgba(15,23,42,.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2"
    >
      {icon ? (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <path d={icon.path} fill="currentColor" />
        </svg>
      ) : (
        <span className="text-[12px] font-bold tracking-[-.04em]">{wordmark}</span>
      )}
    </button>
  );
}

export function IntegrationsOrbitVisual({ className }: VisualProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { active } = useVisualMotion(ref);
  return (
    <VisualRoot
      ref={ref}
      className={className}
      label="Revtrail integrations orbit: Next.js, React, Vue, Astro, Svelte, WordPress, Claude, Cursor, and Dodo Payments"
    >
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative flex h-[240px] w-full max-w-[500px] items-center justify-center sm:h-[280px]">
          <OrbitingCircles
            radius={94}
            iconSize={44}
            duration={46}
            paused={!active}
            className="z-10 p-0.5"
          >
            {outerIntegrations.map((integration) => (
              <IntegrationTile key={integration.name} {...integration} />
            ))}
          </OrbitingCircles>

          <OrbitingCircles
            radius={54}
            iconSize={40}
            duration={34}
            reverse
            paused={!active}
            className="z-10 p-0.5"
          >
            {innerIntegrations.map((integration) => (
              <IntegrationTile key={integration.name} {...integration} />
            ))}
          </OrbitingCircles>

          <div className="pointer-events-none absolute left-1/2 top-1/2 z-20 flex h-[54px] w-[54px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-blue-100 bg-white text-blue-600 shadow-[0_8px_20px_-15px_rgba(15,23,42,.55)]">
            <span className="absolute bottom-[-7px] h-8 w-8 rounded-full bg-blue-400/20 blur-lg" />
            <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-blue-50">
              <TrailMark size={23} />
            </span>
          </div>
        </div>
      </div>
    </VisualRoot>
  );
}
