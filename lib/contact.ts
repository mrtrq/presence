export type Topic = {
  id: string;
  title: string;
  blurb: string;
  tone: "y" | "s" | "c";
};

// Reasons to write, rendered as a crisp hairline editorial list on /contact.
export const topics: Topic[] = [
  {
    id: "research",
    title: "Research & Computational Imaging",
    blurb:
      "Inverse problems, astronomy datasets, scientific ML, or reproducing a paper together.",
    tone: "s",
  },
  {
    id: "build",
    title: "Software & Prototypes",
    blurb:
      "Shipping small, focused web tools, interactive explainers, or early MVPs.",
    tone: "y",
  },
  {
    id: "books",
    title: "Book Recommendations",
    blurb:
      "Send one or two books worth reading over a cup of tea — science, fiction, or craft.",
    tone: "c",
  },
];
