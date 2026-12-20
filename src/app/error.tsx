'use client';
/* Shown when a page could not be loaded or crashed, with a way to carry on. */
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="app-error">
      <i className="bi bi-cloud-slash" />
      <h2>This didn&apos;t load</h2>
      <p>Check your connection and try again. Nothing you sent before this was lost.</p>
      <button type="button" className="btn btn-primary" onClick={() => retry()}><i className="bi bi-arrow-clockwise" /> Try again</button>
    </div>
  );
}
