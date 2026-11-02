"use client";

import { useTexts } from "./content";
import { Ic } from "./icons";
import { useLightbox } from "./lightbox";

// Our Project's photo grid (Photos and Videos in the dashboard): any photo opens full screen. The photos
// take the grid's six places in turn.

const PLACES = [
  ["g--a", null, 820, 461],
  ["g--b", ".1s", 820, 467],
  ["g--c", null, 820, 467],
  ["g--d", ".1s", 820, 447],
  ["g--e", ".2s", 820, 466],
  ["g--f", null, 1286, 550],
];

export function ProjectGallery({ locale }) {
  const { gallery } = useTexts(locale);
  const { open } = useLightbox();
  const list = gallery.map((g) => ({ src: g.src, alt: g.alt, cap: g.cap }));
  return (
    <div className="gallery" id="gallery-grid">
      {gallery.map((g, i) => {
        const [cls, d, w, h] = PLACES[i % PLACES.length];
        return (
          <button
            key={`${g.src}-${i}`}
            className={`g ${cls} rv-clip`}
            style={d ? { "--d": d } : undefined}
            type="button"
            onClick={() => open(list, i)}
          >
            <img src={g.thumb} alt={g.alt} width={w} height={h} decoding="async" loading="lazy" />
            <span className="g__cap">
              <span className="cap">{g.cap}</span>
              <span className="g__plus">
                <Ic id="i-plus" />
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
