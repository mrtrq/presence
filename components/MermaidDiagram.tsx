"use client";

import { useEffect, useId, useState } from "react";

let mermaidInitialized = false;

export function MermaidDiagram({ chart }: { chart: string }) {
  const rawId = useId();
  const renderId = `mermaid-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [svg, setSvg] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setSvg(null);
    setFailed(false);

    async function renderChart() {
      try {
        const { default: mermaid } = await import("mermaid");
        if (!mermaidInitialized) {
          mermaid.initialize({
            startOnLoad: false,
            securityLevel: "strict",
            theme: "base",
            fontFamily: '"Bricolage Grotesque", system-ui, sans-serif',
            themeVariables: {
              background: "#ffffff",
              primaryColor: "#fbf4e2",
              primaryTextColor: "#173626",
              primaryBorderColor: "#173626",
              lineColor: "#173626",
              secondaryColor: "#f6c945",
              tertiaryColor: "#8ccbee",
              edgeLabelBackground: "#ffffff",
              clusterBkg: "#fbf4e2",
              fontSize: "15px",
            },
          });
          mermaidInitialized = true;
        }

        const result = await mermaid.render(renderId, chart.trim());
        if (!cancelled) {
          setSvg(result.svg);
        }
      } catch {
        if (!cancelled) {
          setFailed(true);
        }
      }
    }

    renderChart();

    return () => {
      cancelled = true;
    };
  }, [chart, renderId]);

  if (failed) {
    return (
      <pre className="sheet comparison-card story-code">
        <code>{chart}</code>
      </pre>
    );
  }

  return (
    <figure className="sheet viz-card mermaid-card">
      {svg ? (
        <div
          className="mermaid-stage"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : (
        <div
          className="mermaid-loading"
          role="status"
          aria-label="Rendering diagram"
        />
      )}
    </figure>
  );
}
