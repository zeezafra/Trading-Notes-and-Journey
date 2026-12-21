import Link from "next/link";

export default function NotFound() {
  return (
    <article className="prose">
      <h1>Page not found</h1>
      <p className="lead">That address doesn&rsquo;t match anything here.</p>
      <p><Link href="/">Go to the home page</Link></p>
    </article>
  );
}
