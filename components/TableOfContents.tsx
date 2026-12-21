import type { Heading } from "@/lib/toc";

export default function TableOfContents({ headings }: { headings: Heading[] }) {
  if (headings.length < 3) return null;
  return (
    <nav aria-label="On this page" className="toc">
      <details>
        <summary>On this page</summary>
        <ul>
          {headings.map((h) => (
            <li key={h.id} data-level={h.level}>
              <a href={`#${h.id}`}>{h.text}</a>
            </li>
          ))}
        </ul>
      </details>
    </nav>
  );
}
