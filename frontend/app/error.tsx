"use client";
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="wrap block" role="alert">
      <h2>We couldn’t open this page.</h2>
      <p className="sub">Check your connection and try again. You may need to reselect your images.</p>
      <button type="button" className="btn primary" onClick={retry}>
        Try again
      </button>
    </main>
  );
}
