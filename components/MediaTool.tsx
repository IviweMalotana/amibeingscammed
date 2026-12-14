"use client";

import { useState } from "react";
import type { BrowserReview } from "@/lib/sources/browser";

export default function MediaTool() {
  const [handle, setHandle] = useState("");
  const [platform, setPlatform] = useState<"instagram" | "tiktok">("instagram");
  const [review, setReview] = useState<BrowserReview | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setReview(null);
    try {
      const response = await fetch("/api/media", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ handle, platform }),
      });
      const data = (await response.json()) as { review?: BrowserReview; error?: string };
      if (!response.ok || !data.review) {
        setError(data.error || "Video review failed");
        return;
      }
      setReview(data.review);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <form className="card media-form" onSubmit={run}>
        <div className="field">
          <label htmlFor="media-handle">Seller handle or profile link</label>
          <input
            id="media-handle"
            value={handle}
            onChange={(event) => setHandle(event.target.value)}
            placeholder="@vendor.name or https://www.tiktok.com/@vendor"
            required
          />
        </div>
        <div className="segmented" role="group" aria-label="Platform">
          <button
            type="button"
            className={platform === "instagram" ? "active" : ""}
            onClick={() => setPlatform("instagram")}
          >
            Instagram
          </button>
          <button
            type="button"
            className={platform === "tiktok" ? "active" : ""}
            onClick={() => setPlatform("tiktok")}
          >
            TikTok
          </button>
        </div>
        <button className="button" type="submit" disabled={loading || !handle.trim()}>
          {loading ? "Driving the browser…" : "Pull public videos"}
        </button>
        <p className="small muted" style={{ marginBottom: 0 }}>
          Runs headless Chromium through the residential proxy when one is configured. Public pages
          only. A login wall is reported, never bypassed.
        </p>
        {error && <p className="form-error">{error}</p>}
      </form>

      {review && (
        <section className="card">
          <div className="bulk-actions">
            <div>
              <span className={`tag ${review.ok ? "" : "sev-tag-high"}`}>
                {review.ok ? "Browser run complete" : "Browser run failed"}
              </span>
              <span className="small muted" style={{ marginLeft: 10 }}>
                {review.videos.length} videos · {(review.tookMs / 1000).toFixed(1)}s ·{" "}
                {review.usedProxy ? "residential proxy" : "direct"}
              </span>
            </div>
          </div>
          <p>{review.note}</p>
          {review.loginRequired && (
            <p className="form-error" style={{ marginTop: 0 }}>
              Login wall detected. Add IG_SESSION_JSON / TIKTOK_SESSION_JSON to the server
              environment, not to the browser.
            </p>
          )}
          <div className="video-grid">
            {review.videos.map((video) => (
              <article className="video-card" key={video.url}>
                {video.thumbnail ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={video.thumbnail} alt={video.caption || "Seller video thumbnail"} />
                ) : (
                  <div className="video-empty">No thumbnail</div>
                )}
                <div className="video-body">
                  <p className="small">{video.caption || "No caption captured"}</p>
                  <div className="video-links">
                    <a href={video.url} target="_blank" rel="noopener noreferrer">
                      Open post
                    </a>
                    {video.reverseSearch.slice(0, 2).map((link) => (
                      <a key={link.label} href={link.url} target="_blank" rel="noopener noreferrer">
                        {link.label}
                      </a>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
