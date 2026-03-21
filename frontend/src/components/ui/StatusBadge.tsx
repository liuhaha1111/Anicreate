export default function StatusBadge({label}: {label: string}) {
  return <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-xs text-stone-300">{label}</span>;
}