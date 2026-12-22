import { Fragment } from "react";
import Link from "next/link";
import EditableText from "./EditableText";
import { plain, type Block, type RichTextItem } from "@/lib/notion";

// Turns links to other Notion pages into links inside this site.
function fixHref(href: string): string {
  const m = href.match(/^(?:https?:\/\/[^/]*notion\.[a-z]+)?\/(?:[^?#]*?)([0-9a-f]{32})(?:[?#].*)?$/i);
  if (m && (href.startsWith("/") || /notion\./i.test(href))) return `/lessons/${m[1].toLowerCase()}`;
  return href;
}

function Rich({ items }: { items: RichTextItem[] | undefined }) {
  return (
    <span className="rt">
      {(items ?? []).map((t, i) => {
        const a = t.annotations;
        let node: React.ReactNode = t.plain_text;
        if (a.code) node = <code>{node}</code>;
        if (a.bold) node = <strong>{node}</strong>;
        if (a.italic) node = <em>{node}</em>;
        if (a.strikethrough) node = <s>{node}</s>;
        if (a.underline) node = <u>{node}</u>;
        if (t.href) {
          const href = fixHref(t.href);
          node = href.startsWith("/") ? (
            <Link href={href}>{node}</Link>
          ) : (
            <a href={href} target="_blank" rel="noopener noreferrer">{node}</a>
          );
        }
        return <Fragment key={i}>{node}</Fragment>;
      })}
    </span>
  );
}

function Children({ block, editable }: { block: Block; editable?: boolean }) {
  return block.children?.length ? <NotionBlocks blocks={block.children} editable={editable} /> : null;
}

function SingleBlock({ block: b, editable }: { block: Block; editable?: boolean }) {
  switch (b.type) {
    case "paragraph":
      return plain(b.paragraph.rich_text) || b.children?.length ? (
        <>
          {editable && plain(b.paragraph.rich_text) ? (
            <EditableText blockId={b.id} text={plain(b.paragraph.rich_text)} editedAt={b.last_edited_time}>
              <p><Rich items={b.paragraph.rich_text} /></p>
            </EditableText>
          ) : (
            <p><Rich items={b.paragraph.rich_text} /></p>
          )}
          <Children block={b} editable={editable} />
        </>
      ) : null;

    case "heading_1":
    case "heading_2":
    case "heading_3":
    case "heading_4": {
      // Notion's H1 becomes h2 here: the page title is the only h1.
      const level =
        b.type === "heading_1" ? "h2" : b.type === "heading_2" ? "h3" : b.type === "heading_3" ? "h4" : "h5";
      const Tag = level;
      const data = b[b.type];
      if (data.is_toggleable) {
        return (
          <details className="toggle">
            <summary><Tag id={b.id}><Rich items={data.rich_text} /></Tag></summary>
            <Children block={b} />
          </details>
        );
      }
      return <Tag id={b.id}><Rich items={data.rich_text} /></Tag>;
    }

    case "to_do":
      return (
        <div className="todo">
          <input type="checkbox" checked={Boolean(b.to_do.checked)} readOnly disabled aria-label="Checklist item" />
          <div>
            <Rich items={b.to_do.rich_text} />
            <Children block={b} />
          </div>
        </div>
      );

    case "toggle":
      return (
        <details className="toggle">
          <summary><Rich items={b.toggle.rich_text} /></summary>
          <Children block={b} />
        </details>
      );

    case "quote":
      return (
        <blockquote>
          <Rich items={b.quote.rich_text} />
          <Children block={b} />
        </blockquote>
      );

    case "callout": {
      const icon = b.callout.icon?.type === "emoji" ? (b.callout.icon.emoji as string) : null;
      return (
        <div className="callout">
          {icon ? <span className="callout-icon" aria-hidden="true">{icon}</span> : null}
          <div>
            <Rich items={b.callout.rich_text} />
            <Children block={b} />
          </div>
        </div>
      );
    }

    case "code": {
      const lang = b.code.language as string;
      return (
        <div className="codeblock">
          {lang && lang !== "plain text" ? <span className="lang">{lang}</span> : null}
          <pre><code>{plain(b.code.rich_text)}</code></pre>
        </div>
      );
    }

    case "divider":
      return <hr />;

    case "image": {
      const img = b.image;
      const src = img.type === "file" ? `/api/img/${b.id}` : (img.external?.url as string);
      const caption = plain(img.caption);
      return (
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={caption} loading="lazy" />
          {caption ? <figcaption>{caption}</figcaption> : null}
        </figure>
      );
    }

    case "table": {
      const rows = b.children ?? [];
      const hasHead = Boolean(b.table.has_column_header);
      const hasRowHead = Boolean(b.table.has_row_header);
      const renderRow = (row: Block, ri: number, inHead: boolean) => (
        <tr key={row.id}>
          {(row.table_row.cells as RichTextItem[][]).map((cell, ci) => {
            const Cell = inHead || (hasRowHead && ci === 0) ? "th" : "td";
            return (
              <Cell key={ci} scope={inHead ? "col" : hasRowHead && ci === 0 ? "row" : undefined}>
                <Rich items={cell} />
              </Cell>
            );
          })}
        </tr>
      );
      return (
        <div className="table-wrap">
          <table>
            {hasHead && rows[0] ? <thead>{renderRow(rows[0], 0, true)}</thead> : null}
            <tbody>{rows.slice(hasHead ? 1 : 0).map((r, i) => renderRow(r, i, false))}</tbody>
          </table>
        </div>
      );
    }

    case "column_list":
    case "column":
    case "synced_block":
      return <Children block={b} />;

    case "bookmark":
    case "link_preview": {
      const url = (b[b.type].url as string) ?? "";
      return url ? (
        <p><a href={url} target="_blank" rel="noopener noreferrer">{plain(b[b.type].caption) || url}</a></p>
      ) : null;
    }

    case "equation":
      return <p className="equation"><code>{b.equation.expression}</code></p>;

    case "child_page":
    case "child_database":
    case "table_of_contents":
    case "breadcrumb":
      return null;

    default:
      return <p className="unsupported">This block type ({b.type}) can&rsquo;t be shown on the site yet.</p>;
  }
}

export default function NotionBlocks({ blocks, editable }: { blocks: Block[]; editable?: boolean }) {
  const out: React.ReactNode[] = [];
  let i = 0;
  while (i < blocks.length) {
    const b = blocks[i];
    if (b.type === "bulleted_list_item" || b.type === "numbered_list_item") {
      const type = b.type;
      const group: Block[] = [];
      while (i < blocks.length && blocks[i].type === type) group.push(blocks[i++]);
      const Tag = type === "bulleted_list_item" ? "ul" : "ol";
      out.push(
        <Tag key={group[0].id}>
          {group.map((li) => (
            <li key={li.id}>
              <Rich items={li[type].rich_text} />
              <Children block={li} />
            </li>
          ))}
        </Tag>,
      );
      continue;
    }
    out.push(<SingleBlock key={b.id} block={b} editable={editable} />);
    i++;
  }
  return <>{out}</>;
}
