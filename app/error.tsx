"use client";

/** Shown when a page throws while rendering. Same layout and theme as every other page. */
export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <main>
      <div className="wrap center">
        <p className="label">Something went wrong</p>
        <h1>This page could not be shown</h1>
        <p className="muted">{error.message}</p>
        <div className="actions" style={{ justifyContent: "center" }}>
          <button className="btn" onClick={reset}>Try again</button>
        </div>
      </div>
    </main>
  );
}
