import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const FadeInSection = (props) => {
  const [hasEntered, setVisible] = useState(false);
  // With reduced motion the section shows at once (false on the server).
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false
  );
  const isVisible = hasEntered || reducedMotion;
  const domRef = useRef();

  useEffect(() => {
    const node = domRef.current;
    if (!node || reducedMotion) {
      return;
    }

    let observer;
    const reveal = (target) => {
      setVisible(true);
      if (observer) {
        observer.unobserve(target);
      }
    };

    observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            reveal(entry.target);
          }
        });
      },
      { threshold: 0, rootMargin: "0px" }
    );

    observer.observe(node);

    const rect = node.getBoundingClientRect();
    const viewportHeight =
      window.innerHeight || document.documentElement.clientHeight;
    if (rect.top < viewportHeight && rect.bottom > 0) {
      reveal(node);
    }

    return () => {
      observer.disconnect();
    };
  }, [reducedMotion]);

  return (
    <div
      className={`fade-in-section ${isVisible ? "is-visible" : ""}`}
      ref={domRef}
    >
      {props.children}
    </div>
  );
};

export default FadeInSection;
