import type { Metadata } from "next";
import Link from "next/link";
import Highlight from "@/components/Highlight";
import SearchForm from "@/components/SearchForm";
import { formatDate } from "@/lib/lessons";
import { loadIndex, search, topTags } from "@/lib/search";

export const metadata: Metadata = { title: "Search" };
export const dynamic = "force-dynamic";

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const query = q.trim().slice(0, 100);
  const index = await loadIndex();

  if (!index || !index.docs.length) {
    return (
      <div className="prose wide">
        <h1>Search</h1>
        <p className="lead">The search index hasn&rsquo;t been built yet.</p>
        <p className="note">
          Run <code>npm run index</code> in your project folder (it takes a minute or two), then reload this page.
          On Vercel it builds automatically with every deploy.
        </p>
      </div>
    );
  }

  const { terms, hits } = query ? search(index, query) : { terms: [], hits: [] };

  return (
    <div className="prose wide">
      <h1>Search</h1>
      <SearchForm defaultValue={query} autoFocus={!query} />

      {!query ? (
        <>
          <p className="lead" style={{ marginTop: "2rem" }}>Search the full text of every lesson and reference page.</p>
          <h2>Popular tags</h2>
          <ul className="inline-links">
            {topTags(index).map(({ tag, count }) => (
              <li key={tag}>
                <Link href={`/lessons?tag=${encodeURIComponent(tag)}`}>{tag.replace(/-/g, " ")} <span className="count">{count}</span></Link>
              </li>
            ))}
          </ul>
        </>
      ) : hits.length ? (
        <>
          <p className="lead" style={{ marginTop: "2rem" }}>
            {hits.length} {hits.length === 1 ? "result" : "results"} for &ldquo;{query}&rdquo;.
          </p>
          <ul className="ledger">
            {hits.map(({ doc, snippet }) => (
              <li key={doc.id}>
                <Link href={doc.url}>
                  <span className="n">{doc.kind === "reference" ? "Reference" : doc.category ?? "Lesson"}</span>
                  <span className="t">
                    <Highlight text={doc.title} terms={terms} />
                    <span className="sub"><Highlight text={snippet} terms={terms} /></span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="note" style={{ marginTop: "2rem" }}>
          Nothing matches &ldquo;{query}&rdquo;. Try fewer or shorter words: the start of a word is enough
          (&ldquo;liqu&rdquo; finds &ldquo;liquidity&rdquo;).
        </p>
      )}

      {index.generatedAt ? (
        <p className="note" style={{ marginTop: "3rem" }}>
          Search covers your notes as of {formatDate(index.generatedAt)}. Newer edits appear after the next deploy or
          <code> npm run index</code>.
        </p>
      ) : null}
    </div>
  );
}
