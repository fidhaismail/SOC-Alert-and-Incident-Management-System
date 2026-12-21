export default function Pagination({ page, total, onPrev, onNext, perPageLabel }) {
  return (
    <div className="header-row" style={{ marginTop: 8 }}>
      <button className="btn btn-secondary" onClick={onPrev} disabled={page <= 1}>
        Prev
      </button>
      <span className="muted">{`Page ${page}/${total}`}</span>
      <button className="btn btn-secondary" onClick={onNext} disabled={page >= total}>
        Next
      </button>
    </div>
  );
}