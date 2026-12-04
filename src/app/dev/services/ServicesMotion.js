"use client";

import { useEffect, useRef } from "react";
import { chapterAt, motionMode, sceneOffset, scrollFraction } from "./motion.mjs";

export default function ServicesMotion({ className, children }) {
  const rootRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const wide = window.matchMedia("(min-width: 900px) and (min-height: 650px)");
    const hero = root.querySelector("[data-service-hero]");
    const section = root.querySelector("[data-service-story]");
    const chapters = [...root.querySelectorAll("[data-service-chapter]")];
    const sections = [...root.querySelectorAll("[data-service-reveal]")];
    let active = -1;
    let onScreen = { hero: true, story: true };
    let frame = 0;
    let observer;

    function render() {
      frame = 0;
      const height = window.innerHeight;
      if (root.dataset.motion === "full" && onScreen.hero) {
        root.style.setProperty("--hero-shift", `${scrollFraction(-hero.getBoundingClientRect().top, 0, height * 0.75) * 34}px`);
      }
      if (!onScreen.story || root.dataset.motion === "static") return;
      const rects = chapters.map((chapter) => chapter.getBoundingClientRect());
      const line = height * 0.52;
      const index = chapterAt(rects.map(({ top }) => top), line);
      if (index !== active) {
        active = index;
        section.dataset.chapter = String(index);
      }
      const scene = rects[index];
      if (root.dataset.motion === "full" && scene) {
        section.style.setProperty("--scene-offset", `${sceneOffset(scene.top + scene.height / 2, height)}px`);
      }
    }

    function schedule() {
      if (!frame && (root.dataset.motion === "full" && onScreen.hero || root.dataset.motion !== "static" && onScreen.story)) {
        frame = window.requestAnimationFrame(render);
      }
    }

    function sync() {
      observer?.disconnect();
      window.cancelAnimationFrame(frame);
      frame = 0;
      active = -1;
      onScreen = { hero: true, story: true };
      const mode = motionMode(reduce.matches, wide.matches);
      root.dataset.motion = mode;
      root.style.removeProperty("--hero-shift");
      section.style.removeProperty("--scene-offset");
      sections.forEach((item) => item.removeAttribute("data-visible"));
      if (mode === "static") return;
      if ("IntersectionObserver" in window) {
        observer = new IntersectionObserver((entries) => {
          entries.forEach(({ target, isIntersecting }) => {
            if (target === hero) onScreen.hero = isIntersecting;
            if (target === section) onScreen.story = isIntersecting;
            if (isIntersecting && target.hasAttribute("data-service-reveal")) {
              target.dataset.visible = "true";
              if (target !== hero && target !== section) observer.unobserve(target);
            }
          });
          schedule();
        }, { rootMargin: "8% 0px" });
        new Set([hero, section, ...sections]).forEach((item) => observer.observe(item));
      }
      schedule();
    }

    reduce.addEventListener("change", sync);
    wide.addEventListener("change", sync);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    sync();
    return () => {
      observer?.disconnect();
      window.cancelAnimationFrame(frame);
      reduce.removeEventListener("change", sync);
      wide.removeEventListener("change", sync);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return <div className={className} ref={rootRef}>{children}</div>;
}
