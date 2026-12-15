import type { DeepSummary } from "@/lib/types";

function date(value?: string): string {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" });
}

export default function DeepReview({ deep }: { deep: DeepSummary }) {
  return (
    <section className="panel" id="deep-review">
      <div className="panel-head">
        <h2>Recent posts, captions &amp; comments</h2>
        <span className="mono">
          {deep.postsReviewed} posts · {deep.commentsReviewed} comments
        </span>
      </div>
      <p style={{ fontSize: 13.5, color: "var(--muted)", marginTop: 0 }}>{deep.note}</p>

      {(deep.categories.length > 0 || deep.priceClaims.length > 0 || deep.phoneNumbers.length > 0) && (
        <dl className="cluster-facts" style={{ marginBottom: 16 }}>
          {deep.categories.length > 0 && (
            <>
              <dt>Category</dt>
              <dd>{deep.categories.join(", ")}</dd>
            </>
          )}
          {deep.priceClaims.length > 0 && (
            <>
              <dt>Price claims</dt>
              <dd>{deep.priceClaims.join(" · ")}</dd>
            </>
          )}
          {deep.phoneNumbers.length > 0 && (
            <>
              <dt>Numbers seen</dt>
              <dd className="mono">{deep.phoneNumbers.join(" · ")}</dd>
            </>
          )}
        </dl>
      )}

      {deep.posts.length > 0 && (
        <div className="video-grid">
          {deep.posts.map((post) => (
            <article className="video-card" key={post.url}>
              {post.thumbnail ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={post.thumbnail} alt={post.caption || "Seller post thumbnail"} />
              ) : (
                <div className="video-empty">No thumbnail</div>
              )}
              <div className="video-body">
                <p className="small">{post.caption || "No caption"}</p>
                <p className="small muted" style={{ margin: "0 0 6px" }}>
                  {post.likes ?? 0} likes · {post.comments ?? 0} comments · {post.shares ?? 0} shares
                  {post.createdAt ? ` · ${date(post.createdAt)}` : ""}
                </p>
                <div className="video-links">
                  <a href={post.url} target="_blank" rel="noopener noreferrer">
                    Open post
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {deep.imageNotes.length > 0 && (
        <div style={{ marginTop: 18 }}>
          <h3 style={{ marginBottom: 8 }}>What the images show</h3>
          <ul className="deep-notes">
            {deep.imageNotes.map((note) => (
              <li key={note.postUrl}>
                <strong>{note.product || "Post image"}:</strong> {note.scene || "No description"}
                {note.onScreenText ? (
                  <>
                    {" "}
                    <span className="muted">Text in image: “{note.onScreenText}”</span>
                  </>
                ) : null}
                {note.redFlags.length > 0 && (
                  <div className="deep-red">Flags: {note.redFlags.join("; ")}</div>
                )}
                {note.greenFlags.length > 0 && (
                  <div className="deep-green">Good: {note.greenFlags.join("; ")}</div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {deep.topComments.length > 0 && (
        <div style={{ marginTop: 18 }}>
          <h3 style={{ marginBottom: 8 }}>Top comments</h3>
          <ul className="deep-comments">
            {deep.topComments.map((comment, index) => (
              <li key={`${comment.user || "user"}-${index}`} className={comment.isAuthor ? "author" : ""}>
                <span className="mono">
                  @{comment.user || "user"}
                  {comment.isAuthor ? " (seller)" : ""}
                </span>
                <span>{comment.text}</span>
                {comment.likes > 0 && <span className="muted"> · {comment.likes} likes</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
