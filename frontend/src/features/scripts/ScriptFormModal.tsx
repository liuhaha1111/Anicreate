import {useState} from 'react';
import type {Script} from '@/types/app';

interface ScriptFormModalProps {
  onClose: () => void;
  onSave: (values: Pick<Script, 'title' | 'summary' | 'status'>) => void;
}

export default function ScriptFormModal({onClose, onSave}: ScriptFormModalProps) {
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [status, setStatus] = useState('Draft');

  const isDisabled = !title.trim();

  return (
    <div aria-label="New Script" className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" role="dialog">
      <div className="w-full max-w-xl rounded-2xl border border-white/10 bg-[#121316] p-6 shadow-2xl">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-white">New Script</h2>
            <p className="mt-1 text-sm text-stone-400">Start a new script workspace for the active project.</p>
          </div>
          <button aria-label="Close script form" className="rounded-lg px-3 py-2 text-sm text-stone-400 hover:bg-white/5 hover:text-white" onClick={onClose} type="button">
            Close
          </button>
        </div>

        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (isDisabled) {
              return;
            }

            onSave({
              title: title.trim(),
              summary: summary.trim() || 'New script draft for the local production workflow.',
              status,
            });
          }}
        >
          <label className="block text-sm text-stone-300">
            <span className="mb-2 block">Script Title</span>
            <input
              aria-label="Script Title"
              className="w-full rounded-xl border border-white/10 bg-[#1a1c20] px-4 py-3 text-white placeholder:text-stone-600 focus:border-[#00b4d8]/50 focus:outline-none"
              onChange={(event) => setTitle(event.target.value)}
              value={title}
            />
          </label>

          <label className="block text-sm text-stone-300">
            <span className="mb-2 block">Script Summary</span>
            <textarea
              aria-label="Script Summary"
              className="min-h-28 w-full rounded-xl border border-white/10 bg-[#1a1c20] px-4 py-3 text-white placeholder:text-stone-600 focus:border-[#00b4d8]/50 focus:outline-none"
              onChange={(event) => setSummary(event.target.value)}
              placeholder="Outline the episode, short film, or sequence goals."
              value={summary}
            />
          </label>

          <label className="block text-sm text-stone-300">
            <span className="mb-2 block">Status</span>
            <select
              className="w-full rounded-xl border border-white/10 bg-[#1a1c20] px-4 py-3 text-white focus:border-[#00b4d8]/50 focus:outline-none"
              onChange={(event) => setStatus(event.target.value)}
              value={status}
            >
              <option>Draft</option>
              <option>Outline</option>
              <option>Review</option>
            </select>
          </label>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button className="rounded-xl border border-white/10 px-4 py-2 text-sm text-stone-300 hover:bg-white/5" onClick={onClose} type="button">
              Cancel
            </button>
            <button aria-label="Save Script" className="rounded-xl bg-[#00b4d8] px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50" disabled={isDisabled} type="submit">
              Save Script
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
