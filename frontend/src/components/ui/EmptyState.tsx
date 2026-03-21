import type {ReactNode} from 'react';

export default function EmptyState({title, description, action}: {title: string; description: string; action?: ReactNode}) {
  return (
    <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-8 text-center text-stone-400">
      <h2 className="text-lg font-medium text-white">{title}</h2>
      <p className="mt-2 text-sm">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}