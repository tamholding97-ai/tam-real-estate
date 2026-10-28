"use client";

import { IMG } from "@/content/site";
import { texts } from "@/lib/text";
import { Ic } from "./icons";
import { useLightbox } from "./lightbox";

// Our Project's photo grid: any photo opens full screen.

const ITEMS = [
  ["promenade", "g--a", null, 820, 461],
  ["cafes", "g--b", ".1s", 820, 467],
  ["retail", "g--c", null, 820, 467],
  ["family", "g--d", ".1s", 820, 447],
  ["wellness", "g--e", ".2s", 820, 466],
  ["sports", "g--f", null, 1286, 550],
];

export function ProjectGallery({ locale }) {
  const { T, ALT } = texts(locale);
  const { open } = useLightbox();
  const list = ITEMS.map(([k]) => ({ src: IMG[k], alt: ALT(`alt.${k}`), cap: T(`cap.${k}`) }));
  return (
    <div className="gallery" id="gallery-grid">
      {ITEMS.map(([k, cls, d, w, h], i) => (
        <button key={k} className={`g ${cls} rv-clip`} style={d ? { "--d": d } : undefined} type="button" onClick={() => open(list, i)}>
          <img src={IMG[k]} alt={ALT(`alt.${k}`)} width={w} height={h} decoding="async" loading="lazy" />
          <span className="g__cap">
            <span className="cap">{T(`cap.${k}`)}</span>
            <span className="g__plus">
              <Ic id="i-plus" />
            </span>
          </span>
        </button>
      ))}
    </div>
  );
}
