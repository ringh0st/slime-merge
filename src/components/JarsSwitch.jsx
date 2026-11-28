/**
 * The top of the Jars tab: the jars and the Slime book, one tap apart (owner: the book has no tab of its own; the
 * bottom bar's place went to the Arena).
 * @param page 'jars' | 'book'
 */
export default function JarsSwitch({ page, onPage, bookDot = false }) {
  return (
    <div className="top-switch">
      <div className="tabs" role="tablist" aria-label="Jars and book">
        {[
          ['jars', 'Jars'],
          ['book', 'Book'],
        ].map(([id, label]) => (
          <button key={id} role="tab" aria-selected={page === id} className={`tab ${page === id ? 'on' : ''}`} onClick={() => page !== id && onPage(id)}>
            {label}
            {id === 'book' && bookDot && page !== 'book' && <i className="tab-dot inline" aria-label="something new" />}
          </button>
        ))}
      </div>
    </div>
  );
}
