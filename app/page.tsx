import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { EarthGlobe, Gargantua, Star, Squiggle } from "@/components/Doodles";
import { books } from "@/lib/books";

export default function HomePage() {
  const latest = books.find((b) => b.status === "read");

  return (
    <section className="view home">
      <div>
        <h1>
          Hi! I&apos;m Tarreq
        </h1>
        <p className="lede">
          Currently, I am working as an application developer
          at Bayer Indonesia. I love to read books, especially when accompanied by a cup of tea. 
        </p>
        <div className="row">
          <Link className="btn y" href="/writings">
            Browse writings
          </Link>
          <Link className="btn" href="/contact">
            Get in touch
          </Link>
        </div>
      </div>

      <div className="fl">
        <EarthGlobe className="earth" />
        {/* in Space mode Earth gives way to Gargantua */}
        <Gargantua className="bh" />
        <Star className="dd" style={{ top: "6%", right: "8%" }} />
        <Squiggle className="dd" style={{ bottom: "6%", left: "10%" }} />

        <figure className="card photo" style={{ margin: 0 }}>
          <Image
            src="/avatar.jpg"
            alt="Tarreq standing in front of the Faculty of Computer Science building"
            width={960}
            height={1080}
            sizes="220px"
          />
        </figure>

        {latest && (
          <Link className="card late on-s" href="/books">
            <h3>Last read</h3>
            <b>
              {latest.title} · {latest.author}
            </b>
            <span className="more">
              See the shelf
              <ArrowRight strokeWidth={2.8} aria-hidden="true" />
            </span>
          </Link>
        )}
      </div>
    </section>
  );
}
