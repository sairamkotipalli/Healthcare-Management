'use client';

/** Shown instead of a blank page when a page breaks. */
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="page-content">
      <div className="card empty-state">
        <h1>Something went wrong</h1>
        <p>Please try again. If it keeps happening, sign out and in again.</p>
        <button type="button" className="btn btn-primary" onClick={reset}>Try again</button>
      </div>
    </main>
  );
}
