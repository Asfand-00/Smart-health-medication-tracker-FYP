import React from 'react';

export default function RiskBadge({ level, risk, score = 0 }) {
  const key = (level || risk || 'low').toLowerCase();
  const levels = {
    low: { bg: 'bg-emerald-50 border-emerald-200 text-emerald-700', label: 'Low Risk' },
    moderate: { bg: 'bg-amber-50 border-amber-200 text-amber-700', label: 'Moderate Risk' },
    high: { bg: 'bg-orange-50 border-orange-200 text-orange-700', label: 'High Risk' },
    critical: { bg: 'bg-rose-50 border-rose-300 text-rose-700 font-bold', label: 'Critical Risk' },
  };

  const current = levels[key] || levels.low;

  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${current.bg}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {current.label} {score > 0 && <span className="opacity-80">({score})</span>}
    </span>
  );
}
