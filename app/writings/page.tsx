import type { Metadata } from "next";
import { WorkIndexClient } from "@/components/WorkIndexClient";
import { work, workKinds } from "@/lib/work";
import "./work.css";

export const metadata: Metadata = {
  title: "Writings · Tarreq",
  description:
    "Computational imaging experiments, technical notes, and essays by Muhammad Tarreq.",
};

export default function WritingsIndex() {
  return (
    <section className="view work-view">
      <WorkIndexClient items={work} kinds={workKinds} />
    </section>
  );
}
