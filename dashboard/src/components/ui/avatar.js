import { cn } from "@/lib/cn";
import { initials } from "@/lib/initials";

// The prototype's avatars: initials on a gradient, the pair picked from the name so a person keeps
// their colours everywhere
const PAIRS = [
  ["#094A6A", "#0F7392"],
  ["#0A7C90", "#12B4C9"],
  ["#3B5BA9", "#4D7FD6"],
  ["#5646B0", "#7A6BD6"],
  ["#8A5A2B", "#B9813F"],
  ["#1F6B52", "#2E9473"],
  ["#8A3B57", "#B65C7C"],
  ["#2D4D60", "#587284"],
];

function pairFor(name = "") {
  let hash = 0;
  for (const ch of String(name)) hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
  return PAIRS[hash % PAIRS.length];
}

export function Avatar({ name, className }) {
  const [from, to] = pairFor(name);
  return (
    <span
      aria-hidden
      style={{ backgroundImage: `linear-gradient(135deg, ${from}, ${to})` }}
      className={cn(
        "font-display grid size-8 shrink-0 place-items-center rounded-full text-[13px] leading-none text-white",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
