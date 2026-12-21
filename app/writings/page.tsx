import type { Metadata } from "next";
import { WorkIndexClient } from "@/components/WorkIndexClient";
import { workKinds } from "@/lib/work";
import { getAllWritings } from "@/lib/writings";
import "./work.css";

export const metadata: Metadata = {
  title: "Writings · Tarreq",
  description:
    "Computational imaging experiments, technical notes, and essays by Muhammad Tarreq.",
};

export default function WritingsIndex() {
  const items = getAllWritings();

  return (
    <section className="view work-view">
      <WorkIndexClient items={items} kinds={workKinds} />
    </section>
  );
}
