export default function Home() {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-14">
      <p className="label">The library</p>
      <h1 className="mt-3 text-5xl sm:text-6xl">A quiet room for reading in English.</h1>
      <p className="mt-5 max-w-[62ch] text-muted">
        Shelves arrive in step 3. This page currently shows the design tokens so the palette, type and contrast can be
        checked in both colour schemes.
      </p>

      <section aria-labelledby="tokens" className="mt-12 border-t hairline pt-8">
        <h2 id="tokens" className="text-3xl">
          Tokens
        </h2>
        <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            ["bg", "bg-bg"],
            ["ink", "bg-ink"],
            ["muted", "bg-muted"],
            ["panel", "bg-panel"],
            ["accent", "bg-accent"],
            ["wood-light", "bg-wood-light"],
            ["wood", "bg-wood"],
            ["wood-dark", "bg-wood-dark"],
          ].map(([name, cls]) => (
            <li key={name} className="rounded-md border hairline bg-panel p-3">
              <div className={`h-12 rounded-sm border hairline ${cls}`} />
              <p className="label mt-2">{name}</p>
            </li>
          ))}
        </ul>
        <div className="mt-8 grid gap-6 sm:grid-cols-3">
          <p className="font-display text-3xl">Instrument Serif — headings</p>
          <p>Inter — body copy for comfortable reading at length.</p>
          <p className="label">IBM Plex Mono — labels · B1 · 412 words</p>
        </div>
      </section>
    </div>
  );
}
