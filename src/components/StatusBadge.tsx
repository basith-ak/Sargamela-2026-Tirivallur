interface StatusBadgeProps {
  status: 'Upcoming' | 'Live' | 'Completed';
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  const config = {
    Upcoming: { dot: 'bg-yellow-400', text: 'text-yellow-700', bg: 'bg-yellow-50', label: 'Upcoming' },
    Live: { dot: 'bg-red-500 animate-blink', text: 'text-red-700', bg: 'bg-red-50', label: 'Live' },
    Completed: { dot: 'bg-green-500', text: 'text-green-700', bg: 'bg-green-50', label: 'Completed' },
  };

  const { dot, text, bg, label } = config[status];

  return (
    <span className={`inline-flex items-center gap-1.5 ${bg} ${text} text-[10px] font-semibold px-2 py-0.5 rounded-full`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
}

