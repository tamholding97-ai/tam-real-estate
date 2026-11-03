"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { viewOf } from "@/lib/paths";
import { texts } from "@/lib/text";

// The draft's movement, on every page: the first-visit loader, the curtain between pages, smooth
// scrolling to sections, reveals as things come into view, the counters, the parallax photos, the
// scroll bar and the sticky service cards. Pages only carry the draft's class names (.rv, .rv-clip,
// data-count, #heroImg …); this finds them, also after a page or a list changes.

const NAV_OFFSET = 78;

export function SiteEffects() {
  const pathname = usePathname();
  const router = useRouter();
  const st = useRef(null);

  // ------------------------------------------------------------------ once
  useEffect(() => {
    const html = document.documentElement;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const $ = (s) => document.querySelector(s);
    const $$ = (s) => [...document.querySelectorAll(s)];
    const s = {
      reduce,
      ready: false,
      curtainPending: false,
      vh: window.innerHeight,
      maxY: 1,
      bgRange: 0,
      lastY: -1,
      activeCard: -1,
      cardH: [],
      cardK: [],
      wide: false,
      el: {},
    };
    st.current = s;

    const goTo = (target, immediate) => {
      const el = typeof target === "string" ? $(target) : target;
      const y = el ? Math.max(0, el.getBoundingClientRect().top + window.scrollY - NAV_OFFSET) : 0;
      if (immediate || reduce) {
        html.style.scrollBehavior = "auto";
        window.scrollTo(0, y);
        html.style.scrollBehavior = "";
        return;
      }
      window.scrollTo({ top: y, behavior: "smooth" });
    };
    s.goTo = goTo;

    // ---------------- page parts the frame loop moves (found again on every page)
    const find = () => {
      s.el = {
        nav: $("#nav"),
        progress: $("#progress"),
        bgMove: $("#bgMove"),
        heroImg: $("#heroImg"),
        heroGrid: $("#heroGrid"),
        stats: $("#stats"),
        statsSky: $("#statsSky"),
        cards: $$(".service"),
        sindex: $$("#sindex li"),
        slist: $(".slist"),
        prBanner: $(".pbanner"),
        prMove: $("#prBannerMove"),
        prText: $("#prBannerText"),
        projImg: $("#projImg"),
      };
      s.activeCard = -1;
      s.cardK = [];
    };
    s.find = find;

    const measure = () => {
      const { bgMove, cards } = s.el;
      s.vh = window.innerHeight;
      s.maxY = Math.max(1, document.documentElement.scrollHeight - s.vh);
      s.bgRange = bgMove ? Math.max(0, bgMove.offsetHeight - s.vh * 1.06) : 0;
      s.wide = window.matchMedia("(min-width: 1000px)").matches;
      cards.forEach((c, i) => {
        s.cardH[i] = c.offsetHeight;
        if (!s.wide) {
          c.style.top = "";
          c.style.removeProperty("--k");
          c.style.scale = "";
          s.cardK[i] = 1;
          return;
        }
        c.style.top = `${Math.min(120 + i * 22, s.vh - c.offsetHeight - 24)}px`;
      });
      s.lastY = -1;
      kick();
    };
    s.measure = measure;

    const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const update = (y) => {
      const e = s.el;
      const rtl = html.dir === "rtl";
      const p = clamp(y / s.maxY);
      if (e.progress) e.progress.style.transform = `scaleX(${p})`;
      if (e.bgMove) e.bgMove.style.transform = `translate3d(0,${(-p * s.bgRange).toFixed(1)}px,0)`;
      e.nav?.classList.toggle("is-scrolled", y > 24);
      if (reduce) return;
      const view = html.dataset.view;
      if (view === "home" && e.heroGrid) {
        const tops = e.cards.map((c) => c.getBoundingClientRect().top);
        const stR = e.stats?.getBoundingClientRect();
        if (y < s.vh * 1.3) {
          e.heroImg.style.transform = `translate3d(0,${(y * 0.3).toFixed(1)}px,0)`;
          const k = Math.min(1, y / (s.vh * 0.7));
          e.heroGrid.style.transform = `translate3d(0,${(y * 0.35).toFixed(1)}px,0)`;
          e.heroGrid.style.opacity = (1 - k).toFixed(3);
        }
        if (stR && e.statsSky && stR.bottom > 0 && stR.top < s.vh) {
          const sc = (stR.top + stR.height / 2 - s.vh / 2) / s.vh;
          e.statsSky.style.transform = `translate3d(${(sc * 70 * (rtl ? -1 : 1)).toFixed(1)}px,0,0)`;
        }
        let act = 0;
        tops.forEach((t, i) => {
          if (t < s.vh * 0.5) act = i;
        });
        if (act !== s.activeCard) {
          s.activeCard = act;
          e.sindex.forEach((li, i) => li.classList.toggle("is-active", i === act));
        }
        if (s.wide) {
          for (let ci = 0; ci < e.cards.length; ci++) {
            let kk = 1;
            if (ci < e.cards.length - 1) {
              const gap = tops[ci + 1] - tops[ci] - 22;
              const hh = Math.max(1, s.cardH[ci] - 22);
              kk = clamp(gap / hh);
            }
            if (Math.abs(kk - (s.cardK[ci] ?? 1)) > 0.004) {
              s.cardK[ci] = kk;
              if (kk >= 0.999) {
                e.cards[ci].style.removeProperty("--k");
                e.cards[ci].style.scale = "";
              } else {
                e.cards[ci].style.setProperty("--k", Math.pow(kk, 3).toFixed(3));
                e.cards[ci].style.scale = (0.94 + 0.06 * kk).toFixed(4);
              }
            }
          }
        }
      } else if (view === "properties" && e.prBanner && e.prMove) {
        const bnH = e.prBanner.offsetHeight;
        if (y < bnH + 80) {
          e.prMove.style.transform = `translate3d(0,${(y * 0.42).toFixed(1)}px,0) scale(${(1 + (y / bnH) * 0.06).toFixed(4)})`;
          const kb = Math.min(1, y / (bnH * 0.55));
          e.prText.style.transform = `translate3d(0,${(y * 0.22).toFixed(1)}px,0)`;
          e.prText.style.opacity = (1 - kb).toFixed(3);
        }
      } else if (e.projImg) {
        const r = e.projImg.parentNode.getBoundingClientRect();
        const c = (r.top + r.height / 2 - s.vh / 2) / s.vh;
        e.projImg.style.transform = `translate3d(0,${(c * -60).toFixed(1)}px,0)`;
      }
    };
    let rafQ = false;
    const frame = () => {
      rafQ = false;
      const y = window.scrollY;
      if (y !== s.lastY) {
        update(y);
        s.lastY = y;
        checkHosts();
      }
    };
    const kick = () => {
      if (!rafQ) {
        rafQ = true;
        requestAnimationFrame(frame);
      }
    };
    s.kick = kick;

    // ---------------- reveals, counters, photos
    const seen = new WeakSet();
    let ioAlive = false;
    const io =
      "IntersectionObserver" in window && !reduce
        ? new IntersectionObserver(
            (es) => {
              ioAlive = true;
              es.forEach((e) => {
                if (e.isIntersecting) {
                  e.target.classList.add("in");
                  io.unobserve(e.target);
                }
              });
            },
            { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
          )
        : null;
    // Clipped photos report no visible area, so their (unclipped) container is watched instead
    let clipHosts = [];
    let lastHostCheck = 0;
    const revealHost = (h) => {
      if (h.__done) return;
      h.__done = true;
      h.__clips.forEach((c) => c.classList.add("in"));
      clipIO?.unobserve(h);
    };
    const clipIO =
      "IntersectionObserver" in window && !reduce
        ? new IntersectionObserver(
            (es) => {
              ioAlive = true;
              es.forEach((e) => e.isIntersecting && revealHost(e.target));
            },
            { rootMargin: "0px 0px -10% 0px", threshold: 0 },
          )
        : null;
    function checkHosts(force) {
      if (!clipHosts.length) return;
      const now = performance.now();
      if (!force && now - lastHostCheck < 180) return;
      lastHostCheck = now;
      const h = window.innerHeight;
      clipHosts = clipHosts.filter((x) => {
        if (x.__done || !x.isConnected) return false;
        const r = x.getBoundingClientRect();
        if (r.height > 0 && r.top < h * 0.92 && r.bottom > 0) {
          revealHost(x);
          return false;
        }
        return true;
      });
    }
    s.checkHosts = checkHosts;
    const countUp = (el) => {
      const end = +el.dataset.count;
      const pre = el.dataset.prefix || "";
      let t0 = null;
      const step = (t) => {
        if (!t0) t0 = t;
        const p = Math.min(1, (t - t0) / 1900);
        const e = 1 - Math.pow(2, -10 * p);
        el.textContent = pre + Math.round(end * (p === 1 ? 1 : e));
        if (p < 1) requestAnimationFrame(step);
      };
      el.textContent = `${pre}0`;
      requestAnimationFrame(step);
    };
    const cio =
      "IntersectionObserver" in window && !reduce
        ? new IntersectionObserver(
            (es) =>
              es.forEach((e) => {
                if (e.isIntersecting) {
                  countUp(e.target);
                  cio.unobserve(e.target);
                }
              }),
            { threshold: 0.5 },
          )
        : null;
    const liveIO =
      "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("is-live", e.isIntersecting))) : null;

    // Leave server-rendered parts alone until React has taken them over (a part waiting behind
    // Suspense would otherwise not match what React expects); look again shortly
    const hydrated = (el) => Object.keys(el).some((k) => k.startsWith("__reactFiber"));
    let later = 0;
    const wait = (el) => {
      if (hydrated(el)) return false;
      clearTimeout(later);
      later = setTimeout(() => scan(), 120);
      return true;
    };
    const scan = () => {
      $$(".rv").forEach((el) => {
        if (seen.has(el) || wait(el)) return;
        seen.add(el);
        io ? io.observe(el) : el.classList.add("in");
      });
      $$(".rv-clip").forEach((el) => {
        if (seen.has(el) || wait(el)) return;
        seen.add(el);
        if (!clipIO) {
          el.classList.add("in");
          return;
        }
        const host = el.parentElement;
        if (!host.__clips) {
          host.__clips = [];
          clipIO.observe(host);
          clipHosts.push(host);
        }
        host.__clips.push(el);
      });
      $$("[data-count]").forEach((el) => {
        if (seen.has(el) || wait(el)) return;
        seen.add(el);
        cio?.observe(el);
      });
      $$(".stats").forEach((el) => {
        if (seen.has(el) || wait(el)) return;
        seen.add(el);
        liveIO ? liveIO.observe(el) : el.classList.add("is-live");
      });
      // Card photos fade in once loaded
      $$(".pcard__media img, .ppg img").forEach((img) => {
        if (seen.has(img) || wait(img)) return;
        seen.add(img);
        if (img.complete && img.naturalWidth) img.classList.add("is-in");
        else img.addEventListener("load", () => img.classList.add("is-in"), { once: true });
      });
    };
    s.scan = scan;
    let scanQ = 0;
    const mo = new MutationObserver(() => {
      cancelAnimationFrame(scanQ);
      scanQ = requestAnimationFrame(() => {
        scan();
        checkHosts(true);
      });
    });
    mo.observe(document.getElementById("main") ?? document.body, { childList: true, subtree: true });
    const safety = setTimeout(() => {
      if (!ioAlive) $$(".rv,.rv-clip").forEach((el) => el.classList.add("in"));
    }, 2500);

    // ---------------- links: the curtain between pages, smooth scrolling within one
    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest("a[href]");
      if (!a || a.target || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || !/^\/(en|ar)(\/|$)/.test(url.pathname)) return;
      e.preventDefault();
      if (a.closest(".nav__menu")) a.blur();
      document.documentElement.classList.remove("menu-open");
      const samePage = url.pathname === window.location.pathname;
      if (samePage && url.search === window.location.search) {
        history.replaceState(null, "", url.pathname + url.search + url.hash);
        goTo(url.hash ? url.hash : 0, false);
        return;
      }
      const to = url.pathname + url.search + url.hash;
      // Rent / Buy tabs: same page, other listing type; stay where you are
      if (a.hasAttribute("data-keep")) {
        router.push(to, { scroll: false });
        return;
      }
      if (samePage || reduce) {
        router.push(to, { scroll: false });
        if (!samePage) s.scrollAfter = url.hash || "top";
        return;
      }
      const curtain = $("#curtain");
      curtain.className = "curtain in";
      s.curtainPending = true;
      s.scrollAfter = url.hash || "top";
      setTimeout(() => router.push(to, { scroll: false }), 470);
    };
    document.addEventListener("click", onClick);

    // Services: jump to a card from the index
    const onSindex = (e) => {
      const b = e.target.closest("#sindex button");
      if (!b) return;
      const i = +b.dataset.card;
      const { cards, slist } = s.el;
      const c = cards[i];
      if (!c || !slist) return;
      let top = slist.getBoundingClientRect().top + window.scrollY;
      for (let j = 0; j < i; j++) top += cards[j].offsetHeight + 20;
      const dest = top - (s.wide ? parseFloat(c.style.top) || 120 : 90);
      window.scrollTo({ top: dest, behavior: reduce ? "auto" : "smooth" });
    };
    document.addEventListener("click", onSindex);

    // Copy buttons next to the phone number and email
    const onCopy = (e) => {
      const b = e.target.closest("[data-copy]");
      if (!b) return;
      const { M } = texts(html.lang);
      const tip = b.querySelector(".copy__tip");
      const show = (msg) => {
        tip.textContent = msg;
        tip.classList.add("show");
        clearTimeout(b.__t);
        b.__t = setTimeout(() => tip.classList.remove("show"), 1700);
      };
      const fail = () => {
        const v = b.parentNode.querySelector(".v");
        if (v) {
          const r = document.createRange();
          r.selectNodeContents(v);
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(r);
        }
        show(M("copyFail"));
      };
      try {
        navigator.clipboard.writeText(b.dataset.copy).then(() => show(M("copied")), fail);
      } catch {
        fail();
      }
    };
    document.addEventListener("click", onCopy);

    // ---------------- scroll and size
    const onResize = () => {
      clearTimeout(s.rz);
      s.rz = setTimeout(measure, 120);
    };
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", onResize);
    const ro = new ResizeObserver(() => {
      s.maxY = Math.max(1, document.documentElement.scrollHeight - s.vh);
      s.lastY = -1;
      kick();
    });
    ro.observe(document.body);
    window.addEventListener("load", measure);

    // ---------------- the loader (first visit to any page)
    const heroGo = () => {
      const t = $("#heroTitle");
      if (t) setTimeout(() => t.classList.add("go"), reduce ? 0 : 380);
    };
    const finish = () => {
      if (s.ready) return;
      s.ready = true;
      html.classList.add("is-ready");
      const loader = $("#loader");
      if (loader) {
        loader.classList.add("done");
        // Hidden, not removed: React owns the element (removing it breaks the page when the language changes)
        setTimeout(() => loader.classList.add("gone"), 1600);
      }
      heroGo();
      if (window.location.hash) setTimeout(() => goTo(window.location.hash, false), 700);
    };
    const loader = $("#loader");
    if (reduce || !loader) finish();
    else {
      const ldLine = $("#ldLine");
      const ldPct = $("#ldPct");
      const t0 = performance.now();
      let prog = 0;
      let ldReady = false;
      let minDone = false;
      let imgDone = !$("#heroImg img");
      const chk = () => {
        if (minDone && imgDone) ldReady = true;
      };
      const img = $("#heroImg img");
      if (img) {
        const ok = () => {
          imgDone = true;
          chk();
        };
        if (img.decode) img.decode().then(ok, ok);
        else if (img.complete) ok();
        else {
          img.addEventListener("load", ok, { once: true });
          img.addEventListener("error", ok, { once: true });
        }
      }
      setTimeout(() => {
        minDone = true;
        chk();
      }, 1500);
      setTimeout(() => {
        ldReady = true;
      }, 3400);
      const tick = (now) => {
        const target = ldReady ? 1 : Math.min(0.9, ((now - t0) / 1300) * 0.9);
        prog += (target - prog) * (ldReady ? 0.16 : 0.08);
        if (ldReady && prog > 0.996) prog = 1;
        ldLine.style.transform = `scaleX(${prog.toFixed(3)})`;
        const n = Math.round(prog * 100);
        ldPct.textContent = (n < 10 ? "0" : "") + n;
        if (prog < 1) requestAnimationFrame(tick);
        else setTimeout(finish, 260);
      };
      requestAnimationFrame(tick);
    }
    s.heroGo = heroGo;

    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("click", onSindex);
      document.removeEventListener("click", onCopy);
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("load", measure);
      clearTimeout(safety);
      mo.disconnect();
      ro.disconnect();
      io?.disconnect();
      clipIO?.disconnect();
      cio?.disconnect();
      liveIO?.disconnect();
    };
  }, [router]);

  // ------------------------------------------------------------------ every page
  useEffect(() => {
    const s = st.current;
    if (!s) return;
    const html = document.documentElement;
    html.dataset.view = viewOf(pathname);
    html.classList.remove("lang-out", "menu-open");
    s.find();
    s.scan();
    if (s.scrollAfter) {
      const target = s.scrollAfter;
      s.scrollAfter = null;
      s.goTo(0, true);
      if (target !== "top") requestAnimationFrame(() => s.goTo(target, true));
    }
    s.measure();
    setTimeout(() => s.checkHosts(true), 60);
    if (s.ready) s.heroGo();
    if (s.curtainPending) {
      s.curtainPending = false;
      const curtain = document.getElementById("curtain");
      requestAnimationFrame(() => {
        curtain.className = "curtain out";
        setTimeout(() => {
          curtain.className = "curtain";
        }, 680);
      });
    }
  }, [pathname]);

  return null;
}
