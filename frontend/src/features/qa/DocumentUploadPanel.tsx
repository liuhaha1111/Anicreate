import type {ProjectDocumentRecord} from '@/lib/api/documents';

function formatTimestamp(value: string) {
  return new Date(value).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function statusClassName(status: ProjectDocumentRecord['status']) {
  if (status === 'ready') {
    return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
  }

  if (status === 'failed') {
    return 'bg-[#e63946]/15 text-[#ff9aa2] border-[#e63946]/30';
  }

  if (status === 'processing') {
    return 'bg-amber-500/15 text-amber-200 border-amber-500/30';
  }

  return 'bg-[#00b4d8]/15 text-[#8ae8ff] border-[#00b4d8]/30';
}

export default function DocumentUploadPanel({
  documents,
  isUploading,
  onRetry,
  onUpload,
  retryingDocumentId,
}: {
  documents: ProjectDocumentRecord[];
  isUploading: boolean;
  onRetry: (documentId: string) => Promise<void>;
  onUpload: (file: File) => Promise<void>;
  retryingDocumentId: string | null;
}) {
  return (
    <section aria-label="Document Library" className="rounded-2xl border border-white/5 bg-[#121316]/70 p-4">
      <div className="flex flex-col gap-3 border-b border-white/5 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-medium text-white">Document Library</h2>
          <p className="mt-1 text-sm text-stone-400">Upload project files, watch ingestion states, and keep retrieval grounded in source material.</p>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-[#1a1c20] px-4 py-2 text-sm text-white hover:border-[#00b4d8]/40">
          <span>{isUploading ? 'Uploading...' : 'Upload Document'}</span>
          <input
            aria-label="Upload Knowledge Document"
            className="sr-only"
            disabled={isUploading}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) {
                return;
              }

              void onUpload(file).finally(() => {
                event.target.value = '';
              });
            }}
            type="file"
          />
        </label>
      </div>

      <div className="mt-4 space-y-3">
        {documents.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-4 text-sm text-stone-400">
            No remote documents yet. Upload a file to start ingestion.
          </p>
        ) : (
          documents.map((document) => (
            <article key={document.id} className="rounded-2xl border border-white/8 bg-[#0f1013] p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="text-sm font-medium text-white">{document.filename}</h3>
                  <p className="mt-1 text-xs text-stone-500">Updated {formatTimestamp(document.updatedAt)}</p>
                </div>
                <span className={`inline-flex rounded-full border px-3 py-1 text-xs uppercase tracking-[0.2em] ${statusClassName(document.status)}`}>
                  {document.status}
                </span>
              </div>
              {document.summary ? <p className="mt-3 text-sm leading-6 text-stone-300">{document.summary}</p> : null}
              {document.failureReason ? <p className="mt-3 text-sm text-[#ff9aa2]">{document.failureReason}</p> : null}
              {document.status === 'failed' ? (
                <div className="mt-4 flex justify-end">
                  <button
                    aria-label={`Retry ${document.filename}`}
                    className="rounded-xl border border-[#e63946]/35 bg-[#e63946]/10 px-4 py-2 text-sm font-medium text-[#ffd5d8] hover:border-[#e63946]/50 disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={retryingDocumentId === document.id}
                    onClick={() => {
                      void onRetry(document.id);
                    }}
                    type="button"
                  >
                    {retryingDocumentId === document.id ? 'Retrying...' : 'Retry'}
                  </button>
                </div>
              ) : null}
            </article>
          ))
        )}
      </div>
    </section>
  );
}
