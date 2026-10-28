"use client";

import { useState } from "react";
import { POSTS, IMG } from "@/content/site";
import { postHref } from "@/lib/paths";
import { texts } from "@/lib/text";
import { Ic } from "./icons";

// The blog's category filter and its article cards, and an article's share buttons.

export function BlogList({ locale }) {
  const { T, A } = texts(locale);
  const [cat, setCat] = useState("all");
  const cats = ["all", ...POSTS.map((p) => p.key)];
  return (
    <>
      <div className="bl-filter" role="group" aria-label={A("aria.cats")}>
        {cats.map((c) => (
          <button key={c} type="button" className={cat === c ? "is-on" : undefined} aria-pressed={cat === c} onClick={() => setCat(c)}>
            {T(c === "all" ? "art.all" : `${c}.cat`)}
          </button>
        ))}
      </div>
      <div className="posts">
        {POSTS.map((p, i) => (
          <article
            key={p.slug}
            className={`post${i === 0 ? " post--feature" : ""} rv`}
            style={i ? { "--d": `.${i}s` } : undefined}
            hidden={cat !== "all" && cat !== p.key}
          >
            <a className="post__link" href={postHref(locale, p.slug)}>
              <span className="post__media rv-clip">
                <img src={IMG[p.img]} alt="" width={i === 0 ? 1400 : 1200} height={i === 0 ? 788 : 683} decoding="async" loading="lazy" />
                {i === 0 && <span className="post__flag">{T("bl.featured")}</span>}
              </span>
              <span className="post__body">
                <span className="post__meta">
                  <span>{T(`${p.key}.cat`)}</span>
                  <i />
                  <span>{T(`${p.key}.read`)}</span>
                </span>
                <span className="post__title">{T(`${p.key}.title`)}</span>
                <span className="post__ex">{T(`${p.key}.ex`)}</span>
                <span className="post__by">
                  <img src="/img/logo.webp" alt="" width="440" height="252" loading="lazy" />
                  <span>{T("bl.by")}</span>
                </span>
                <span className="post__more">
                  <span>{T("bl.read")}</span>
                  <Ic id="i-arrow" className="ic ic-dir" />
                </span>
              </span>
            </a>
          </article>
        ))}
      </div>
    </>
  );
}

export function ShareArticle({ locale, title, url }) {
  const { A, X } = texts(locale);
  const [copied, setCopied] = useState("");
  return (
    <div className="art-share">
      <p className="art-aside__h">{texts(locale).T("art.share")}</p>
      <div className="art-share__row">
        <a className="art-sh art-sh--wa" href={`https://wa.me/?text=${encodeURIComponent(`${title} – ${url}`)}`} target="_blank" rel="noopener" aria-label={A("aria.shareWa")}>
          <svg aria-hidden="true">
            <use href="#b-wa" />
          </svg>
        </a>
        <a className="art-sh" href={`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${title}\n${url}`)}`} aria-label={A("aria.shareMail")}>
          <Ic id="i-mail" />
        </a>
        <button
          className="art-sh"
          type="button"
          aria-label={A("aria.copyLink")}
          onClick={() => {
            try {
              navigator.clipboard.writeText(url).then(
                () => setCopied(X("linkCopied")),
                () => setCopied(url),
              );
            } catch {
              setCopied(url);
            }
          }}
        >
          <Ic id="i-link" />
        </button>
      </div>
      <p className="art-copied" role="status">
        {copied}
      </p>
    </div>
  );
}
