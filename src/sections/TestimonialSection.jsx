import { useRef, useEffect, useCallback } from "react";
import { cards } from "../constants";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const TestimonialSection = () => {
  // refs
  const vdRef = useRef([]); // array of video DOM nodes
  const observerRef = useRef(null);
  const containerRef = useRef(null);

  // helper: safe play/pause (checks state to avoid redundant calls)
  const safePlay = useCallback((video) => {
    if (!video) return;
    // many browsers block autoplay with sound; ensure muted is true for autoplay
    if (video.muted && video.paused) {
      // only attempt if video has data
      try {
        const playPromise = video.play();
        if (playPromise && typeof playPromise.then === "function") {
          playPromise.catch(() => {
            /* ignore playback error (autoplay blocked, etc.) */
          });
        }
      } catch (e) {
        // ignore
      }
    }
  }, []);

  const safePause = useCallback((video) => {
    if (!video) return;
    if (!video.paused) {
      try {
        video.pause();
      } catch (e) {
        // ignore
      }
    }
  }, []);

  // IntersectionObserver to auto play videos when visible on screen
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const idx = Number(entry.target.dataset.idx);
          const video = vdRef.current[idx];
          if (!video) return;

          if (entry.isIntersecting && entry.intersectionRatio > 0.5) {
            // if user hasn't explicitly hovered/focused, play
            safePlay(video);
          } else {
            // pause when less visible
            safePause(video);
          }
        });
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1] }
    );

    // observe each card element (we'll attach observer to the parent .vd-card)
    const cardsEls = containerRef.current?.querySelectorAll(".vd-card") ?? [];
    cardsEls.forEach((el) => observerRef.current.observe(el));

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
        observerRef.current = null;
      }
    };
  }, [safePlay, safePause]);

  // GSAP animations (scoped and cleaned up)
  useGSAP(() => {
    // use gsap.context to scope selectors to containerRef
    const ctx = gsap.context(() => {
      // initial style
      gsap.set(".testimonials-section", { marginTop: "-140vh" });

      // primary title movement timeline
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: ".testimonials-section",
          start: "top bottom",
          end: "200% top",
          scrub: true,
        },
      });

      tl.to(".testimonials-section .first-title", { xPercent: 70 })
        .to(".testimonials-section .sec-title", { xPercent: 25 }, "<")
        .to(".testimonials-section .third-title", { xPercent: -50 }, "<");

      // pin and reveal videos
      const pinTl = gsap.timeline({
        scrollTrigger: {
          trigger: ".testimonials-section",
          start: "10% top",
          end: "200% top",
          scrub: 1.5,
          pin: true,
        },
      });

      pinTl.from(".vd-card", {
        yPercent: 150,
        stagger: 0.2,
        ease: "power1.inOut",
      });

      // cleanup function returned to useGSAP will be invoked by the library automatically if provided
      return () => {
        // kill timelines & ScrollTriggers created by these timelines
        pinTl.kill();
        tl.kill();
        ScrollTrigger.getAll().forEach((st) => st.kill());
      };
    }, containerRef);

    // return context revert to cleanup automatically
    return () => ctx.revert();
  }, [/* dependencies if any dynamic selectors/props */]);

  // hover/focus handlers (these augment IntersectionObserver playback)
  const handleMouseEnter = useCallback(
    (index) => {
      const video = vdRef.current[index];
      if (!video) return;
      // ensure muted for autoplay
      video.muted = true;
      safePlay(video);
    },
    [safePlay]
  );

  const handleMouseLeave = useCallback(
    (index) => {
      const video = vdRef.current[index];
      if (!video) return;
      safePause(video);
    },
    [safePause]
  );

  const handleFocus = useCallback(
    (index) => {
      const video = vdRef.current[index];
      if (!video) return;
      video.muted = true;
      safePlay(video);
    },
    [safePlay]
  );

  const handleBlur = useCallback(
    (index) => {
      const video = vdRef.current[index];
      if (!video) return;
      safePause(video);
    },
    [safePause]
  );

  return (
    <section className="testimonials-section" ref={containerRef}>
      <div className="absolute size-full flex flex-col items-center pt-[5vw]">
        <h1 className="text-black first-title">What's</h1>
        <h1 className="text-light-brown sec-title">Everyone</h1>
        <h1 className="text-black third-title">Talking</h1>
      </div>

      <div className="pin-box">
        {cards.map((card, index) => (
          <div
            key={index}
            data-idx={index}
            className={`vd-card ${card.translation ?? ""} ${card.rotation ?? ""}`}
            onMouseEnter={() => handleMouseEnter(index)}
            onMouseLeave={() => handleMouseLeave(index)}
            onFocus={() => handleFocus(index)}
            onBlur={() => handleBlur(index)}
            tabIndex={0} // make focusable for keyboard users
            aria-label={card.ariaLabel ?? `testimonial ${index + 1}`}
            role="button" // treat as interactive preview region
            style={{ outline: "none" }}
          >
            <video
              ref={(el) => (vdRef.current[index] = el)}
              src={card.src}
              // prefer metadata preload for faster first frame; avoids heavy downloads
              preload={card.preload ?? "metadata"}
              // allow poster image fallback (recommended in card data)
              poster={card.poster ?? ""}
              playsInline
              muted
              loop
              className="size-full object-cover"
            />
            {/* Optional: include a visually-hidden play indicator for assistive tech */}
            <span className="sr-only">Preview video</span>
          </div>
        ))}
      </div>
    </section>
  );
};

export default TestimonialSection;
