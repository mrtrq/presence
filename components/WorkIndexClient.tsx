"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Kind } from "@/lib/content";
import { workHref, type WorkItem } from "@/lib/work";

export function WorkIndexClient({
  items,
  kinds,
}: {
  items: WorkItem[];
  kinds: Kind[];
}) {
  const [activeKind, setActiveKind] = useState<string>("all");

  const presentKindIds = new Set(items.map((item) => item.kind));
  const presentKinds = kinds.filter((k) => presentKindIds.has(k.id));
  const showFilters = presentKinds.length > 1;

  const filtered =
    activeKind === "all"
      ? items
      : items.filter((item) => item.kind === activeKind);

  const toneByKind = new Map(kinds.map((k) => [k.id, k.tone]));
  const count = String(filtered.length).padStart(2, "0");
  const countLabel = `${count} ${filtered.length === 1 ? "piece" : "pieces"}`;

  const [lead, ...rest] = filtered;

  return (
    <div className="work-shell">
      <header className="work-head">
        <div className="work-head-copy">
          <h1>Writings</h1>
          <p className="work-subtitle">
            Computational imaging experiments, technical notes, and essays.
          </p>
        </div>

        <div className="work-head-meta">
          <span className="work-count">{countLabel}</span>
          {showFilters && (
            <div
              className="work-filters"
              role="group"
              aria-label="Filter writings by category"
            >
              <button
                type="button"
                className="work-filter"
                aria-pressed={activeKind === "all"}
                onClick={() => setActiveKind("all")}
              >
                All
              </button>
              {presentKinds.map((kind) => (
                <button
                  key={kind.id}
                  type="button"
                  className="work-filter"
                  aria-pressed={activeKind === kind.id}
                  onClick={() => setActiveKind(kind.id)}
                >
                  {kind.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      {lead && (
        <Link href={workHref(lead)} prefetch={true} className="work-lead">
          <div className="work-lead-top">
            <div className="work-lead-heading">
              <p className="work-kicker">
                <i
                  className={`work-kicker-dot tone-${toneByKind.get(lead.kind) ?? "p"}`}
                  aria-hidden="true"
                />
                {lead.kicker}
              </p>
              <h2>{lead.title}</h2>
            </div>

            <div className="work-lead-aside">
              <p className="work-summary">{lead.summary}</p>
              <div className="work-meta-row">
                <span className="work-readtime">{lead.readTime}</span>
                <span className="work-cta">
                  <span className="work-cta-label">Read article</span>
                  <ArrowRight className="work-cta-icon" aria-hidden="true" />
                </span>
              </div>
            </div>
          </div>

          {lead.cover && (
            <figure className="work-plate">
              <div className="work-plate-media">
                <Image
                  src={lead.cover.src}
                  alt={lead.cover.alt}
                  width={lead.cover.width}
                  height={lead.cover.height}
                  preload
                  fetchPriority="high"
                  sizes="(max-width: 820px) 100vw, 1000px"
                />
              </div>
              {lead.cover.caption && (
                <figcaption className="work-plate-caption">
                  {lead.cover.caption}
                </figcaption>
              )}
            </figure>
          )}
        </Link>
      )}

      {rest.length > 0 && (
        <div className="work-grid" data-count={rest.length}>
          {rest.map((item) => (
            <Link
              key={item.slug}
              href={workHref(item)}
              prefetch={true}
              className="work-card"
            >
              <div>
                <p className="work-kicker">
                  <i
                    className={`work-kicker-dot tone-${toneByKind.get(item.kind) ?? "p"}`}
                    aria-hidden="true"
                  />
                  {item.kicker}
                </p>
                <h3>{item.title}</h3>
                <p className="work-card-summary">{item.summary}</p>
              </div>

              <div className="work-meta-row">
                <span className="work-readtime">{item.readTime}</span>
                <span className="work-cta">
                  <span className="work-cta-label">Read article</span>
                  <ArrowRight className="work-cta-icon" aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
