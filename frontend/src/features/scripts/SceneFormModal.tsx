import {useState} from 'react';

interface SceneFormModalProps {
  onClose: () => void;
  onSave: (title: string) => void;
}

export default function SceneFormModal({onClose, onSave}: SceneFormModalProps) {
  const [title, setTitle] = useState('');
  const isDisabled = !title.trim();

  return (
    <div aria-label="New Scene" className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" role="dialog">
      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#121316] p-6 shadow-2xl">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-white">New Scene</h2>
            <p className="mt-1 text-sm text-stone-400">Add the next scene to the active script.</p>
          </div>
          <button aria-label="Close scene form" className="rounded-lg px-3 py-2 text-sm text-stone-400 hover:bg-white/5 hover:text-white" onClick={onClose} type="button">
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

            onSave(title.trim());
          }}
        >
          <label className="block text-sm text-stone-300">
            <span className="mb-2 block">Scene Title</span>
            <input
              aria-label="Scene Title"
              className="w-full rounded-xl border border-white/10 bg-[#1a1c20] px-4 py-3 text-white placeholder:text-stone-600 focus:border-[#00b4d8]/50 focus:outline-none"
              onChange={(event) => setTitle(event.target.value)}
              value={title}
            />
          </label>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button className="rounded-xl border border-white/10 px-4 py-2 text-sm text-stone-300 hover:bg-white/5" onClick={onClose} type="button">
              Cancel
            </button>
            <button aria-label="Save Scene" className="rounded-xl bg-[#e63946] px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50" disabled={isDisabled} type="submit">
              Save Scene
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
