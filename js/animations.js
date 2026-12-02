export function initAnimations() {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion || !window.gsap || !window.ScrollTrigger || window.matchMedia("(max-width: 680px)").matches) return;

  window.gsap.registerPlugin(window.ScrollTrigger);
  const section = document.querySelector(".editorial");
  const image = document.querySelector(".editorial-image");
  const copy = document.querySelector(".editorial-copy");
  if (!section || !image || !copy) return;

  const timeline = window.gsap.timeline({
    scrollTrigger: {
      trigger: section,
      start: "top top",
      end: "+=85%",
      pin: true,
      scrub: 0.8,
      invalidateOnRefresh: true
    }
  });
  timeline.to(image, { scaleX: 2, scaleY: 1.12, ease: "none" }, 0)
    .to(copy, { opacity: 0, x: -18, ease: "none" }, 0.35);

  window.addEventListener("load", () => window.ScrollTrigger.refresh(), { once: true });
}
