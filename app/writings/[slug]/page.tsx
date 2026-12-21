import type { Metadata } from "next";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { AiAcknowledgement } from "@/components/AiAcknowledgement";
import { ArticleReadingBar } from "@/components/ArticleReadingBar";
import { KeepReading } from "@/components/KeepReading";
import { MarkdownBody } from "@/components/MarkdownBody";
import { workKinds } from "@/lib/work";
import { getAllWritings, getWritingBySlug } from "@/lib/writings";
import "../../blog/story.css";

export function generateStaticParams() {
  return getAllWritings().map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = getWritingBySlug(slug);
  if (!item) return { title: "Writings · Tarreq" };
  return {
    title: `${item.title} · Tarreq`,
    description: item.summary,
  };
}

export default async function WorkEntry({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = getWritingBySlug(slug);

  if (!item) notFound();
  if (item.href) redirect(item.href);

  const kind = workKinds.find((k) => k.id === item.kind);

  return (
    <section className="view story">
      <article className="article-shell">
        <ArticleReadingBar title={item.title} readTime={item.readTime} />

        <header className="article-hero">
          <p className="article-kicker">{item.kicker || kind?.label}</p>
          <h1>{item.title}</h1>
          <p className="article-lede">{item.summary}</p>
        </header>

        {item.cover && (
          <section className="viz-section">
            <div className="viz-card sheet">
              <div className="viz-frame">
                <Image
                  src={item.cover.src}
                  alt={item.cover.alt}
                  width={item.cover.width}
                  height={item.cover.height}
                  className="story-img"
                  sizes="(max-width: 820px) 100vw, 1000px"
                />
              </div>
              {item.cover.caption && (
                <p className="story-caption">{item.cover.caption}</p>
              )}
            </div>
          </section>
        )}

        {item.markdown ? (
          <MarkdownBody content={item.markdown} />
        ) : (
          item.body &&
          item.body.length > 0 && (
            <div className="article-copy">
              {item.body.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          )
        )}

        {item.link && (
          <div className="row" style={{ marginTop: "1.8rem" }}>
            <a
              className="btn y cta"
              href={item.link.href}
              target={item.link.external ? "_blank" : undefined}
              rel={item.link.external ? "noreferrer" : undefined}
            >
              {item.link.label}
            </a>
          </div>
        )}

        <AiAcknowledgement />
        <KeepReading currentSlug={item.slug} />
      </article>
    </section>
  );
}
