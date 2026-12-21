import type { Metadata } from "next";
import Image from "next/image";
import { AiAcknowledgement } from "@/components/AiAcknowledgement";
import { ArticleReadingBar } from "@/components/ArticleReadingBar";
import { KeepReading } from "@/components/KeepReading";
import { ConvergenceExplorer } from "./ConvergenceExplorer";

export const metadata: Metadata = {
  title: "How Not to Hallucinate a Black Hole | Muhammad Tarreq",
  description:
    "Python experiments with sparse Fourier measurements, L-BFGS-B optimization, and why computational imaging priors must be tested against shapes that are not rings.",
};

export default function ComputationalImagingPriorsPage() {
  return (
    <article className="article-shell">
      <ArticleReadingBar
        title="How Not to Hallucinate a Black Hole"
        readTime="6 min read"
      />
      <header className="article-hero">
        <p className="article-kicker">Computational imaging · Python experiment</p>
        <h1>How Not to Hallucinate a Black Hole</h1>
        <p className="article-lede">
          A regular camera records brightness pixel by pixel. A radio telescope array like the
          Event Horizon Telescope sees sparse, noisy fragments of a 2D Fourier transform instead.
          When 72.5% of the measurements are missing, the solver needs assumptions to fill the
          gaps, and bad assumptions can invent structure that was never there.
        </p>
      </header>

      <div className="metric-grid" aria-label="Experiment summary metrics">
        <div className="metric-card sheet">
          <p className="card-kicker">Sampled Fourier plane</p>
          <strong>27.5%</strong>
          <span>Sparse elliptical tracks in 2D (u, v) space, leaving 72.5% unmeasured.</span>
        </div>
        <div className="metric-card sheet">
          <p className="card-kicker">Image error (NRMSE)</p>
          <strong>0.70 &rarr; 0.25</strong>
          <span>Drop from naive zero-filling to combined smoothness (TV2) and sparsity (L1).</span>
        </div>
        <div className="metric-card sheet">
          <p className="card-kicker">Solver convergence</p>
          <strong>27 steps</strong>
          <span>Steered by L-BFGS-B, keeping pixels at zero or above at every step.</span>
        </div>
      </div>

      <div className="article-grid">
        <aside className="article-side sheet">
          <p className="card-kicker">Forward model</p>
          <p>
            Every measurement pipeline can be written as <code>y = A x + noise</code>. Here{" "}
            <code>x</code> is the hidden 48 x 48 sky brightness, and <code>A</code> masks out
            72.5% of its 2D Fourier frequencies.
          </p>
          <p className="card-muted">
            Because millions of images produce the exact same readings on the sampled 27.5%, an
            exact fit to the measurements does not guarantee an accurate image.
          </p>
        </aside>

        <section className="article-copy">
          <h2>1. The trouble with taking data literally</h2>
          <p>
            Last week I finished watching Katie Bouman&apos;s lecture on computational imaging and
            kept thinking about one strange fact. A phone camera measures light directly. An
            interferometer array does not measure pixels at all.
          </p>
          <p>
            To build real intuition, I wrote a small Python simulation using <code>numpy</code>,
            2D FFTs, and a standard optimizer called <code>L-BFGS-B</code>. I started with a
            synthetic 48 x 48 scene of an asymmetric glowing ring, threw away 72.5% of its Fourier
            frequencies, and added Gaussian noise.
          </p>
          <p>
            My first instinct was to put zeros in all the missing frequencies and run an inverse
            2D FFT. Astronomers call the result a <strong>dirty image</strong>. On paper, its data
            loss on the measured frequencies is <code>0.000</code>. On screen, it is full of cloudy
            streaks and negative pixel values, with an image error (<code>NRMSE</code>, where 0
            means a perfect match) of <code>0.700</code>.
          </p>

          <h2>2. Teaching the solver common sense</h2>
          <p>
            A naive inverse treats every pixel pattern as equally likely. Real scenes do not look
            like random static. Light intensity cannot be negative. Neighboring pixels in plasma
            tend to vary smoothly (<code>TV2</code>), and most of deep space is dark sky (
            <code>L1</code> sparsity).
          </p>
          <div className="sheet comparison-card story-formula">
            argmin_(x &gt;= 0) &nbsp; 0.5 * || M * (F(x) - y) ||_2^2 &nbsp;+&nbsp; w_tv2 * TV2(x)
            &nbsp;+&nbsp; w_l1 * ||x||_1
          </div>
          <p>
            The first term keeps the image faithful to the telescope measurements. The extra
            penalties are <strong>priors</strong>, acting as tie-breakers based on how real images
            behave.
          </p>
          <p>
            To find the best balance, <code>L-BFGS-B</code> walks downhill step by step. Instead of
            zig-zagging blindly like basic gradient descent, it remembers how the slope changed over
            the last few steps to steer more directly toward the bottom, while locking any pixel
            that tries to go negative at zero.
          </p>
          <p>The core objective fits in a dozen lines of Python:</p>
          <pre className="sheet comparison-card story-code">
            <code>{`def objective(x_flat):
    x = x_flat.reshape(shape)
    # 1. Data fidelity: match only the sampled (u, v) Fourier mask
    residual = mask * (np.fft.fft2(x, norm="ortho") - y)
    loss = 0.5 * np.sum(np.abs(residual) ** 2)
    grad = np.fft.ifft2(residual, norm="ortho").real

    # 2. Priors: smoothness (TV2) + sparsity (L1), with bounds x >= 0
    l_tv, g_tv = tv2_and_grad(x)
    l_1, g_1 = np.sum(x), np.ones_like(x)
    return loss + w_tv2 * l_tv + w_l1 * l_1, (grad + w_tv2 * g_tv + w_l1 * g_1).ravel()`}</code>
          </pre>
        </section>
      </div>

      <ConvergenceExplorer />

      <div className="article-grid">
        <aside className="article-side sheet">
          <p className="card-kicker">Regularization tradeoff</p>
          <p>
            Priors behave like regularization in machine learning. With zero smoothness, positivity
            alone pushes noise into sharp white pixels (<code>NRMSE = 1.00</code>).
          </p>
          <p className="card-muted">
            Push the penalties too high (<code>TV2 = 3, L1 = 0.3</code>) and the solver blurs away
            real structure while dimming total brightness (<code>NRMSE = 0.90</code>).
          </p>
        </aside>

        <section className="article-copy">
          <h2>3. Finding the edge between noise and blur</h2>
          <p>
            To map where the priors help and where they hurt, I swept a 7 x 7 grid across{" "}
            <code>w_tv2</code> and <code>w_l1</code>. Three distinct regimes appeared right away:
            noisy spikes at the under-regularized corner, a clean sweet spot at{" "}
            <code>TV2 = 0.03</code> (<code>NRMSE = 0.21</code>), and a dim smear when both weights
            are pushed too hard.
          </p>
        </section>
      </div>

      <section className="viz-section">
        <div className="viz-card sheet">
          <div className="viz-header">
            <div>
              <p className="card-kicker">Hyperparameter sweep · 49 runs</p>
              <h2>The prior weight landscape</h2>
            </div>
            <p>
              Each cell records the NRMSE against the true ring for a pair of smoothness and
              sparsity weights, alongside thumbnails from three regimes.
            </p>
          </div>
          <div className="viz-frame">
            <Image
              src="/blog/computational-imaging-priors/blog_fig2_heatmap.png"
              alt="7 by 7 NRMSE heatmap across w_tv2 and w_l1 with callout thumbnails for under-regularized, sweet spot, and over-regularized reconstructions"
              width={1808}
              height={1031}
              unoptimized
              className="story-img"
            />
          </div>
        </div>
      </section>

      <div className="article-grid">
        <aside className="article-side sheet">
          <p className="card-kicker">Why test non-rings?</p>
          <p>
            If an imaging pipeline only gets tested on synthetic rings, it is impossible to tell
            whether a ring in real data came from the sky or from the code.
          </p>
          <p className="card-muted">
            In the matrix below, every column sees the exact same 27.5% Fourier mask and noise
            level across four completely different truths.
          </p>
        </aside>

        <section className="article-copy">
          <h2>4. The trap of seeing what was already expected</h2>
          <p>
            After watching priors reshape missing data, one uncomfortable question kept coming back.
            What happens if a prior encodes the exact shape an astronomer hopes to find?
          </p>
          <p>
            I tested this by running two pipelines across four hidden scenes: an Asymmetric Ring,
            Two Separate Blobs, a Solid Flat Disk, and a Thin Crescent. The neutral pipeline used
            only smoothness and sparsity (<code>TV2 = 0.25 + L1 = 0.015</code>). The biased pipeline
            added a template penalty pulling pixels toward a ring.
          </p>

          <div className="sheet comparison-card story-table-wrap">
            <table className="story-table">
              <thead>
                <tr>
                  <th>Hidden Truth</th>
                  <th>Naive (No Prior)</th>
                  <th>Neutral (TV2 + L1)</th>
                  <th>Biased Ring Prior</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Asymmetric Ring</td>
                  <td><code>0.70</code></td>
                  <td><code>0.25</code></td>
                  <td><code>0.08</code></td>
                </tr>
                <tr>
                  <td>Two Separate Blobs</td>
                  <td><code>0.73</code></td>
                  <td><code>0.28</code></td>
                  <td><code>0.80</code></td>
                </tr>
                <tr>
                  <td>Solid Flat Disk</td>
                  <td><code>0.77</code></td>
                  <td><code>0.44</code></td>
                  <td><code>0.59</code></td>
                </tr>
                <tr>
                  <td>Thin Crescent</td>
                  <td><code>0.71</code></td>
                  <td><code>0.26</code></td>
                  <td><code>0.42</code></td>
                </tr>
              </tbody>
            </table>
          </div>

          <p>
            The third row is hard to forget. When the hidden truth was a solid flat disk, the
            biased prior took sparse measurements of a filled circle and carved a fake black hole
            shadow right into the middle of it. When the truth was two separate blobs, it bent them
            into an arc.
          </p>
          <p>
            The neutral prior never hit <code>0.08</code> on the ring, yet it did something far
            more honest. It recovered all four shapes without lying about any of them.
          </p>
        </section>
      </div>

      <section className="viz-section">
        <div className="viz-card sheet">
          <div className="viz-header">
            <div>
              <p className="card-kicker">Hallucination stress test</p>
              <h2>Four hidden truths under the same mask</h2>
            </div>
            <p>
              A biased prior looks sharp when the truth happens to match its assumption, and invents
              a ring everywhere else.
            </p>
          </div>
          <div className="viz-frame">
            <Image
              src="/blog/computational-imaging-priors/blog_fig3_hallucination_matrix.png"
              alt="4 by 4 comparison matrix showing Ground Truth, Naive Inverse, Neutral Prior, and Biased Ring Prior across Ring, Two Blobs, Solid Flat Disk, and Thin Crescent"
              width={1632}
              height={1761}
              unoptimized
              className="story-img"
            />
          </div>
        </div>
      </section>

      <div className="article-grid">
        <aside className="article-side sheet">
          <p className="card-kicker">Takeaway</p>
          <p>
            When most of the frequency plane is missing, an image is always a negotiation between
            measurements and assumptions.
          </p>
        </aside>

        <section className="article-copy">
          <h2>What stayed with me</h2>
          <p>
            Running this experiment changed how I look at computational images. The point of a prior
            is not to force a prettier picture onto sparse data. The point is to narrow down the
            infinite set of mathematically valid answers without smuggling expectations into the
            result.
          </p>
          <p>
            That is why real pipelines like <code>eht-imaging</code> validate their regularizers on
            synthetic blobs, disks, and crescents long before pointing them at the center of a
            galaxy.
          </p>

          <h2>References</h2>
          <ul className="source-list">
            <li>
              <a
                href="https://www.youtube.com/watch?v=vqSFzPgSUq4&t=3122s"
                target="_blank"
                rel="noreferrer"
              >
                Illuminating the Hidden Universe with Physics and AI (Katie Bouman)
              </a>
            </li>
            <li>
              <a
                href="https://github.com/berthyf96/eht_imaging_tutorial"
                target="_blank"
                rel="noreferrer"
              >
                Event Horizon Telescope Imaging Tutorial (eht-imaging)
              </a>
            </li>
            <li>
              <a
                href="https://iopscience.iop.org/article/10.3847/2041-8213/ab0e85"
                target="_blank"
                rel="noreferrer"
              >
                First M87 Event Horizon Telescope Results IV: Imaging the Central Supermassive Black
                Hole
              </a>
            </li>
          </ul>
        </section>
      </div>

      <AiAcknowledgement />
      <KeepReading currentSlug="computational-imaging-priors" />
    </article>
  );
}
