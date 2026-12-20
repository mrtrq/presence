"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function ArticleReadingBar({
  title,
  readTime,
  backHref = "/writings",
  backLabel = "Writings",
}: {
  title: string;
  readTime?: string;
  backHref?: string;
  backLabel?: string;
}) {
  const barRef = useRef<HTMLDivElement>(null);
  const [showTitle, setShowTitle] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const bar = barRef.current;
    const scrollEl = bar?.closest<HTMLElement>(".view");
    if (!bar || !scrollEl) return;

    const scope = bar.closest<HTMLElement>(".article-shell") ?? scrollEl;
    const heading = scope.querySelector<HTMLElement>(".article-hero h1");

    let observer: IntersectionObserver | null = null;
    if (heading && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (entry) {
            setShowTitle(!entry.isIntersecting);
          }
        },
        { root: scrollEl },
      );
      observer.observe(heading);
    }

    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const max = scrollEl.scrollHeight - scrollEl.clientHeight;
      const next = max > 0 ? Math.min(1, Math.max(0, scrollEl.scrollTop / max)) : 0;
      setProgress(next);
    };

    const onScroll = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    scrollEl.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      observer?.disconnect();
      scrollEl.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  return (
    <div className="reading-bar" ref={barRef}>
      <Link href={backHref} prefetch={true} className="reading-bar-back">
        <ArrowLeft className="ic" strokeWidth={2.6} aria-hidden="true" />
        <span>{backLabel}</span>
      </Link>
      <span
        className="reading-bar-title"
        data-visible={showTitle ? "true" : "false"}
        aria-hidden={!showTitle}
      >
        {title}
      </span>
      {readTime && <span className="reading-bar-meta">{readTime}</span>}
      <span
        className="reading-bar-progress"
        style={{ transform: `scaleX(${progress})` }}
        aria-hidden="true"
      />
    </div>
  );
}
