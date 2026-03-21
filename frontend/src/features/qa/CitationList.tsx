import type {QaCitation} from '@/lib/api/qa';

export default function CitationList({citations}: {citations: QaCitation[]}) {
  if (citations.length === 0) {
    return null;
  }

  return (
    <section className="mt-4 rounded-2xl border border-white/10 bg-[#0f1013] p-4">
      <h3 className="text-xs uppercase tracking-[0.24em] text-[#00b4d8]">Sources</h3>
      <div className="mt-3 space-y-3">
        {citations.map((citation) => (
          <article key={`${citation.sourceType}-${citation.sourceId}`} className="rounded-2xl border border-white/8 bg-[#121316] p-4">
            <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.18em] text-stone-500">
              <span>{citation.sourceType.replace('_', ' ')}</span>
              {citation.chunkIndex !== undefined ? <span>chunk {citation.chunkIndex}</span> : null}
            </div>
            <h4 className="mt-2 text-sm font-medium text-white">{citation.title}</h4>
            <p className="mt-2 text-sm leading-6 text-stone-300">{citation.excerpt}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
