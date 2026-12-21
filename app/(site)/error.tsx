"use client";

export default function SiteError({ reset }: { error: Error; reset: () => void }) {
  return (
    <article className="prose">
      <h1>Something went wrong</h1>
      <p className="lead">This page hit an unexpected error. It&rsquo;s usually temporary.</p>
      <button type="button" className="primary" onClick={reset}>Try again</button>
    </article>
  );
}
