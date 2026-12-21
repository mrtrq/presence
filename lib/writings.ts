import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import type { EntryLink } from "./content";
import { work, type WorkCover, type WorkItem } from "./work";

export type WritingDocument = WorkItem & {
  markdown?: string;
};

const WRITINGS_DIR = path.join(process.cwd(), "content", "writings");

function parseDate(value: unknown): string | undefined {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  return undefined;
}

function parseCover(value: unknown): WorkCover | undefined {
  if (!value || typeof value !== "object") return undefined;
  const raw = value as Record<string, unknown>;
  if (
    typeof raw.src !== "string" ||
    typeof raw.alt !== "string" ||
    typeof raw.width !== "number" ||
    typeof raw.height !== "number"
  ) {
    return undefined;
  }
  return {
    src: raw.src,
    alt: raw.alt,
    width: raw.width,
    height: raw.height,
    ...(typeof raw.caption === "string" && raw.caption.trim().length > 0
      ? { caption: raw.caption }
      : {}),
  };
}

function parseLink(value: unknown): EntryLink | undefined {
  if (!value || typeof value !== "object") return undefined;
  const raw = value as Record<string, unknown>;
  if (typeof raw.label !== "string" || typeof raw.href !== "string") {
    return undefined;
  }
  return {
    label: raw.label,
    href: raw.href,
    ...(typeof raw.external === "boolean" ? { external: raw.external } : {}),
  };
}

function stripLeadingH1(body: string): string {
  return body.replace(/^\s*#\s+[^\r\n]+(?:\r?\n)+/, "").trim();
}

function estimateReadTime(markdown: string): string {
  const words = markdown.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 220));
  return `${minutes} min read`;
}

function readMarkdownWritings(): WritingDocument[] {
  if (!fs.existsSync(WRITINGS_DIR)) {
    return [];
  }

  const entries = fs.readdirSync(WRITINGS_DIR, { withFileTypes: true });
  const docs: WritingDocument[] = [];

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith(".md")) continue;

    const filePath = path.join(WRITINGS_DIR, entry.name);
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = matter(raw);
    const data = parsed.data as Record<string, unknown>;

    const fallbackSlug = entry.name.replace(/\.md$/, "");
    const slug =
      typeof data.slug === "string" && data.slug.trim().length > 0
        ? data.slug.trim()
        : fallbackSlug;

    const markdown = stripLeadingH1(parsed.content);
    const title =
      typeof data.title === "string" && data.title.trim().length > 0
        ? data.title.trim()
        : slug;
    const kind =
      typeof data.kind === "string" && data.kind.trim().length > 0
        ? data.kind.trim()
        : "essay";
    const kicker = typeof data.kicker === "string" ? data.kicker.trim() : "";
    const summary = typeof data.summary === "string" ? data.summary.trim() : "";
    const readTime =
      typeof data.readTime === "string" && data.readTime.trim().length > 0
        ? data.readTime.trim()
        : estimateReadTime(markdown);
    const date = parseDate(data.date);
    const href =
      typeof data.href === "string" && data.href.trim().length > 0
        ? data.href.trim()
        : undefined;
    const cover = parseCover(data.cover);
    const link = parseLink(data.link);

    docs.push({
      slug,
      title,
      kind,
      kicker,
      summary,
      readTime,
      ...(date ? { date } : {}),
      ...(href ? { href } : {}),
      ...(cover ? { cover } : {}),
      ...(link ? { link } : {}),
      markdown,
    });
  }

  return docs;
}

function loadMergedDocuments(): WritingDocument[] {
  const bySlug = new Map<string, WritingDocument>();

  for (const item of work) {
    bySlug.set(item.slug, item);
  }

  for (const doc of readMarkdownWritings()) {
    bySlug.set(doc.slug, doc);
  }

  return Array.from(bySlug.values()).sort((a, b) =>
    (b.date ?? "").localeCompare(a.date ?? ""),
  );
}

export function getAllWritings(): WorkItem[] {
  return loadMergedDocuments().map((doc) => {
    const item: WritingDocument = { ...doc };
    delete item.markdown;
    return item;
  });
}

export function getWritingBySlug(slug: string): WritingDocument | undefined {
  return loadMergedDocuments().find((item) => item.slug === slug);
}
