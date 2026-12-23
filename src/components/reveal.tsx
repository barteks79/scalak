"use client";

import { useEffect } from "react";

/** Elementy z data-reveal wchodzą raz, gdy pojawią się na ekranie. Bez JS i przy ograniczonym ruchu są widoczne od razu. */
export function Reveal() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries
          .filter((e) => e.isIntersecting)
          .forEach(({ target }, i) => {
            observer.unobserve(target);
            target.classList.remove("reveal-wait");
            target.animate([{ opacity: 0, translate: "0 1.75rem" }, { opacity: 1, translate: "0 0" }], {
              duration: 700,
              delay: i * 80,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              fill: "backwards",
            });
          });
      },
      { rootMargin: "0px 0px -12%" },
    );

    // To, co już widać albo jest wyżej, zostaje bez animacji.
    const waiting = [...document.querySelectorAll("[data-reveal]")].filter(
      (el) => el.getBoundingClientRect().top > innerHeight,
    );
    for (const el of waiting) {
      el.classList.add("reveal-wait");
      observer.observe(el);
    }
    return () => {
      observer.disconnect();
      // Stopka jest wspólna dla stron, więc nie może zostać ukryta po przejściu dalej.
      for (const el of waiting) el.classList.remove("reveal-wait");
    };
  }, []);

  return null;
}
