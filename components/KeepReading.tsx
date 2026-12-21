import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { workHref } from "@/lib/work";
import { getAllWritings } from "@/lib/writings";

export function KeepReading({ currentSlug }: { currentSlug: string }) {
  const others = getAllWritings()
    .filter((item) => item.slug !== currentSlug)
    .slice(0, 3);
  if (others.length === 0) return null;

  return (
    <aside className="keep-reading" aria-label="Keep reading">
      <p className="keep-kicker">Keep reading</p>
      <div className="keep-grid">
        {others.map((item) => (
          <Link
            key={item.slug}
            href={workHref(item)}
            prefetch={true}
            className="keep-card"
          >
            <span className="keep-card-kicker">{item.kicker}</span>
            <h3 className="keep-card-title">{item.title}</h3>
            <p className="keep-card-summary">{item.summary}</p>
            <span className="keep-card-foot">
              <span className="keep-card-meta">{item.readTime}</span>
              <span className="keep-card-cta">
                <span>Read article</span>
                <ArrowRight className="ic" strokeWidth={2.4} aria-hidden="true" />
              </span>
            </span>
          </Link>
        ))}
      </div>
    </aside>
  );
}
