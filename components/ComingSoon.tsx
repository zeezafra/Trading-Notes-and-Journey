export default function ComingSoon({
  title,
  lead,
  when,
}: {
  title: string;
  lead: string;
  when: string;
}) {
  return (
    <article className="prose">
      <h1>{title}</h1>
      <p className="lead">{lead}</p>
      <p className="note">Nothing to show yet. This page fills in during {when}.</p>
    </article>
  );
}
