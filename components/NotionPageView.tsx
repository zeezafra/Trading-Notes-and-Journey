import Link from "next/link";
import Breadcrumbs, { type Crumb } from "./Breadcrumbs";
import NotionBlocks from "./NotionBlocks";
import TableOfContents from "./TableOfContents";
import { pageTitle, type Block, type Json } from "@/lib/notion";
import { phaseNumber, type SluggedLesson } from "@/lib/lessons";
import { extractHeadings } from "@/lib/toc";

type Related = { lesson: SluggedLesson; shared: string[] };

export default function NotionPageView({
  page,
  blocks,
  crumbs,
  lesson,
  prev,
  next,
  related,
  facts,
  editable,
}: {
  page: Json;
  blocks: Block[];
  crumbs: Crumb[];
  lesson?: SluggedLesson;
  prev?: SluggedLesson | null;
  next?: SluggedLesson | null;
  related?: Related[];
  facts?: { label: string; value: string }[];
  editable?: boolean;
}) {
  const title = pageTitle(page);
  const phaseN = lesson ? phaseNumber(lesson.phase) : null;

  return (
    <article className="prose blocks">
      <Breadcrumbs crumbs={crumbs} />
      <h1>{title}</h1>

      {lesson ? (
        <dl className="meta">
          {lesson.category ? (
            <div>
              <dt>Category</dt>
              <dd><Link href={`/lessons?category=${encodeURIComponent(lesson.category)}`}>{lesson.category}</Link></dd>
            </div>
          ) : null}
          {lesson.phase ? (
            <div>
              <dt>Phase</dt>
              <dd>{phaseN ? <Link href={`/lessons?phase=${phaseN}`}>{lesson.phase}</Link> : lesson.phase}</dd>
            </div>
          ) : null}
          {lesson.tags.length ? (
            <div>
              <dt>Tags</dt>
              <dd className="taglist">
                {lesson.tags.map((t) => (
                  <Link key={t} href={`/lessons?tag=${encodeURIComponent(t)}`}>{t}</Link>
                ))}
              </dd>
            </div>
          ) : null}
        </dl>
      ) : null}

      {!lesson && facts?.length ? (
        <dl className="meta">
          {facts.map((f) => (
            <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>
          ))}
        </dl>
      ) : null}

      <TableOfContents headings={extractHeadings(blocks)} />

      {blocks.length ? <NotionBlocks blocks={blocks} editable={editable} /> : <p className="note">This page has no content yet.</p>}

      {related?.length ? (
        <section aria-labelledby="related-h">
          <h2 id="related-h">Related lessons</h2>
          <ul className="ledger">
            {related.map(({ lesson: r, shared }) => (
              <li key={r.id}>
                <Link href={`/lessons/${r.slug}`}>
                  <span className="n">{r.category ?? ""}</span>
                  <span className="t">
                    {r.title}
                    <span className="sub">Shared tags: {shared.join(", ")}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {prev || next ? (
        <nav className="pager" aria-label="Lesson navigation">
          {prev ? (
            <Link href={`/lessons/${prev.slug}`} rel="prev">
              <span className="dir">Previous</span>
              <span className="ttl">{prev.title}</span>
            </Link>
          ) : <span />}
          {next ? (
            <Link href={`/lessons/${next.slug}`} rel="next" className="pager-next">
              <span className="dir">Next</span>
              <span className="ttl">{next.title}</span>
            </Link>
          ) : <span />}
        </nav>
      ) : null}
    </article>
  );
}
