import type { Metadata } from "next";
import { CopyEmail } from "@/components/CopyEmail";
import { NightSkyObservatory } from "@/components/NightSkyObservatory";
import { profile } from "@/lib/content";
import "./contact.css";

export const metadata: Metadata = {
  title: "Contact · Tarreq",
  description:
    "Reach out to Muhammad Tarreq for computational imaging, astronomy research, software prototypes, or book recommendations.",
};

export default function ContactPage() {
  return (
    <section className="view contact-view quiet">
      <NightSkyObservatory>
        <h1>Contact</h1>
        <p className="obs-subtitle">
          Always glad to hear from people building, researching, or reading
          something worth sharing.
        </p>
        <div className="obs-actions">
          <CopyEmail email={profile.email} />
          <a
            className="btn"
            href={profile.github}
            target="_blank"
            rel="noreferrer"
          >
            GitHub
          </a>
          <a
            className="btn"
            href={profile.medium}
            target="_blank"
            rel="noreferrer"
          >
            Medium
          </a>
        </div>
      </NightSkyObservatory>
    </section>
  );
}
