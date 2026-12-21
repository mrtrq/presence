import type { EntryLink, Kind } from "./content";

export type WorkCover = {
  src: string;
  alt: string;
  width: number;
  height: number;
  caption?: string;
};

export type WorkItem = {
  slug: string;
  title: string;
  kind: string;
  kicker: string;
  summary: string;
  readTime: string;
  date?: string;
  /** Direct destination for custom interactive stories (e.g. /blog/...). Defaults to /writings/[slug]. */
  href?: string;
  cover?: WorkCover;
  /** Inline paragraphs for standard full-article pages rendered at /writings/[slug]. */
  body?: string[];
  link?: EntryLink;
};

export const workKinds: Kind[] = [
  { id: "research", label: "Research", tone: "s" },
  { id: "essay", label: "Essays", tone: "y" },
];

export const work: WorkItem[] = [
  {
    slug: "computational-imaging-priors",
    title: "How Not to Hallucinate a Black Hole",
    kind: "research",
    kicker: "Computational imaging · Python experiment",
    summary:
      "Radio telescopes like the Event Horizon Telescope do not record pixels — they capture sparse, noisy fragments of a 2D Fourier plane. A numpy and L-BFGS-B experiment testing how priors fill the missing 72.5% without inventing fake structure.",
    readTime: "6 min read",
    date: "2026-11-01",
    href: "/blog/computational-imaging-priors",
    cover: {
      src: "/blog/computational-imaging-priors/blog_fig1_convergence.png",
      alt: "Six-panel convergence strip showing a synthetic glowing ring sharpening from noisy iteration 0 (NRMSE 0.70) to iteration 27 (NRMSE 0.25), above an L-BFGS-B loss trajectory plot.",
      width: 2174,
      height: 857,
      caption:
        "27.5% sampled Fourier plane · NRMSE 0.70 → 0.25 · 27 L-BFGS-B steps",
    },
  },
];

export function workHref(item: WorkItem): string {
  return item.href ?? `/writings/${item.slug}`;
}
