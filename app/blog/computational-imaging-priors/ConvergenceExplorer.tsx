"use client";

import Image from "next/image";
import { useState } from "react";

type ViewMode = "gif" | "trajectory";

export function ConvergenceExplorer() {
  const [view, setView] = useState<ViewMode>("gif");

  return (
    <section className="viz-section">
      <div className="viz-card sheet">
        <div className="viz-header">
          <div>
            <p className="card-kicker">Optimization run</p>
            <h2>From dirty image to ring in 27 steps</h2>
          </div>
          <p>
            With 72.5% of Fourier space missing, clamping negative pixels to zero causes data loss
            to jump briefly at step 1. From there, smoothness and sparsity guide the solver toward
            a clean asymmetric ring.
          </p>
        </div>

        <div className="method-filter" role="tablist" aria-label="Convergence view">
          <button
            type="button"
            role="tab"
            aria-selected={view === "gif"}
            className={view === "gif" ? "is-active" : undefined}
            onClick={() => setView("gif")}
          >
            Animated iterations
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === "trajectory"}
            className={view === "trajectory" ? "is-active" : undefined}
            onClick={() => setView("trajectory")}
          >
            Loss &amp; NRMSE curve
          </button>
        </div>

        <div className="viz-frame">
          {view === "gif" ? (
            <Image
              src="/blog/computational-imaging-priors/blog_fig1_convergence.gif"
              alt="Animated L-BFGS-B optimization turning a noisy dirty image into a glowing ring over 27 iterations"
              width={1640}
              height={800}
              unoptimized
              className="story-img"
            />
          ) : (
            <Image
              src="/blog/computational-imaging-priors/blog_fig1_convergence.png"
              alt="Six optimization snapshots from iteration 0 to 27 alongside image error NRMSE and Fourier data fidelity loss curves"
              width={2174}
              height={857}
              unoptimized
              className="story-img"
            />
          )}
        </div>

        <p className="story-caption">
          Run parameters: 48 x 48 synthetic ring, 27.5% Fourier coverage across 12 elliptical tracks,
          smoothness <code>w_tv2 = 0.25</code>, sparsity <code>w_l1 = 0.015</code>, and pixel
          brightness kept at zero or above. Image error drops from <code>0.700</code> to{" "}
          <code>0.246</code>.
        </p>
      </div>
    </section>
  );
}
