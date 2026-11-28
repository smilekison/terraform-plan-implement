export default function Loading() {
  return (
    <main className="page" aria-busy="true" aria-live="polite">
      <div className="page-head">
        <div style={{ width: "min(520px, 70%)" }}>
          <div className="skeleton" style={{ width: 120, height: 10, marginBottom: 14 }} />
          <div className="skeleton" style={{ width: 260, height: 30, marginBottom: 12 }} />
          <div className="skeleton" style={{ width: "100%", maxWidth: 420, height: 12 }} />
        </div>
      </div>
      <div className="stat-grid">
        {Array.from({ length: 4 }, (_, index) => <div className="card" key={index}><div className="skeleton" style={{ width: "45%", height: 10 }} /><div className="skeleton" style={{ width: "65%", height: 28, marginTop: 18 }} /></div>)}
      </div>
      <section className="card" style={{ minHeight: 260 }}>
        <div className="skeleton" style={{ width: 180, height: 14, marginBottom: 20 }} />
        <div className="skeleton" style={{ width: "100%", height: 150 }} />
      </section>
      <span className="sr-only">Loading workspace page…</span>
    </main>
  );
}
