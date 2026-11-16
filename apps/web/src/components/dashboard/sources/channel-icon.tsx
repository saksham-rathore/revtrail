import styles from "./sources.module.css";

const PATHS: Record<string, string> = {
  direct: "M5 4l11 5-4.6 1.6L9.8 15z",
  search: "M8.5 14a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM12.6 12.6 16.5 16.5",
  social:
    "M7 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM2.5 16c0-2.5 2-4 4.5-4s4.5 1.5 4.5 4M13 8.5a2 2 0 1 0 0-4M14 12c2 .3 3.5 1.6 3.5 4",
  referral:
    "M8.5 11.5l3-3M7 9.5L5.4 11a2.8 2.8 0 0 0 4 4L11 13.5M13 10.5L14.6 9a2.8 2.8 0 0 0-4-4L9 6.5",
  ai: "M10 3l1.4 4.1L15.5 8.5l-4.1 1.4L10 14l-1.4-4.1L4.5 8.5l4.1-1.4zM15.5 13l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z",
  email: "M3.5 5.5h13v9h-13zM3.5 6l6.5 5 6.5-5",
  paid: "M10 3.5v13M13 6.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2.2 0 3 6 1.5 6 4.6 0 1.4-1.3 2.2-3 2.2-1.4 0-2.6-.5-3.2-1.5",
  other: "M5 10h.01M10 10h.01M15 10h.01",
};

function kindFor(name: string): keyof typeof PATHS {
  const key = name.trim().toLowerCase();
  if (key.startsWith("ai")) return "ai";
  if (key in PATHS) return key as keyof typeof PATHS;
  return "other";
}

export function isChannelName(name: string): boolean {
  return kindFor(name) !== "other" || name.trim().toLowerCase() === "other";
}

/** Glyph tile for a traffic channel (Direct, Search, Social, ...). */
export function ChannelIcon({ name }: { name: string }) {
  const path = PATHS[kindFor(name)];
  return (
    <span className={styles.channelIcon} aria-hidden="true">
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d={path} />
      </svg>
    </span>
  );
}
