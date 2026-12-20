/** Grey placeholder rows while a list loads for the first time, so the page does not jump when data arrives. */
export function Skeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="skeleton" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => <div key={i} className="row"><span /><span /><span /></div>)}
    </div>
  );
}
