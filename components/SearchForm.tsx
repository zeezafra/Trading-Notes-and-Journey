export default function SearchForm({ defaultValue = "", autoFocus = false }: { defaultValue?: string; autoFocus?: boolean }) {
  return (
    <form role="search" action="/search" method="get" className="searchform">
      <label htmlFor="q" className="sr">Search your notes</label>
      <input
        id="q"
        name="q"
        type="search"
        defaultValue={defaultValue}
        placeholder="Search lessons, terms, tags"
        autoComplete="off"
        autoFocus={autoFocus}
      />
      <button type="submit" className="primary">Search</button>
    </form>
  );
}
