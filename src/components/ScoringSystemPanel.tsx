import React from 'react';
import { ScoringConfig } from '@/types';
import { Trophy, Medal, Award, Users, User } from 'lucide-react';

interface ScoringSystemPanelProps {
  config: ScoringConfig;
  className?: string;
  compact?: boolean;
}

export default function ScoringSystemPanel({ config, className = '', compact = false }: ScoringSystemPanelProps) {
  const getPositionIcon = (pos: number) => {
    switch (pos) {
      case 1:
        return <Trophy size={18} className="text-yellow-500" />;
      case 2:
        return <Medal size={18} className="text-slate-400" />;
      case 3:
        return <Award size={18} className="text-amber-700" />;
      default:
        return <Award size={18} className="text-gray-400" />;
    }
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Position Points */}
      <div>
        <div className="flex items-center justify-between mb-2 pb-1 border-b border-gray-100">
          <span className="font-oswald font-bold text-xs uppercase tracking-wider text-gray-700">
            Position Points
          </span>
          <div className="flex items-center gap-4 text-xs font-semibold text-gray-500">
            <span className="flex items-center gap-1"><Users size={13} className="text-crimson" /> Group</span>
            <span className="flex items-center gap-1"><User size={13} className="text-blue-600" /> Individual</span>
          </div>
        </div>

        <div className="space-y-1.5">
          {config.positions.map((p) => (
            <div
              key={p.position}
              className="flex items-center justify-between p-2.5 bg-gray-50 hover:bg-gray-100/80 rounded-xl transition-colors border border-gray-100"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-white shadow-xs flex items-center justify-center">
                  {getPositionIcon(p.position)}
                </div>
                <span className="font-oswald font-semibold text-gray-800 text-sm">
                  {p.label || `${p.position} Place`}
                </span>
              </div>
              <div className="flex items-center gap-4 text-sm font-mono-num font-bold">
                <span className="bg-red-50 text-crimson px-2 py-0.5 rounded-md min-w-[50px] text-center border border-red-100">
                  {p.groupPoints} pts
                </span>
                <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md min-w-[50px] text-center border border-blue-100">
                  {p.individualPoints} pts
                </span>
              </div>
            </div>
          ))}
          {config.positions.length === 0 && (
            <div className="text-center py-2 text-xs text-gray-400 italic">No position points configured</div>
          )}
        </div>
      </div>

      {/* Grade Points */}
      {config.grades && config.grades.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-2 pb-1 border-b border-gray-100">
            <span className="font-oswald font-bold text-xs uppercase tracking-wider text-gray-700">
              Grade Points
            </span>
            <div className="flex items-center gap-4 text-xs font-semibold text-gray-500">
              <span className="flex items-center gap-1"><Users size={13} className="text-crimson" /> Group</span>
              <span className="flex items-center gap-1"><User size={13} className="text-blue-600" /> Individual</span>
            </div>
          </div>

          <div className="space-y-1.5">
            {config.grades.map((g) => (
              <div
                key={g.grade}
                className="flex items-center justify-between p-2.5 bg-gray-50 hover:bg-gray-100/80 rounded-xl transition-colors border border-gray-100"
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-7 h-7 rounded-lg text-white font-oswald font-black text-xs flex items-center justify-center shadow-xs"
                    style={{ backgroundColor: g.color || '#16a34a' }}
                  >
                    {g.grade}
                  </div>
                  <span className="font-oswald font-semibold text-gray-800 text-sm">
                    Grade {g.grade}
                  </span>
                </div>
                <div className="flex items-center gap-4 text-sm font-mono-num font-bold">
                  <span className="bg-red-50 text-crimson px-2 py-0.5 rounded-md min-w-[50px] text-center border border-red-100">
                    +{g.groupPoints} pts
                  </span>
                  <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md min-w-[50px] text-center border border-blue-100">
                    +{g.individualPoints} pts
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Footer line required by spec */}
      <div className="text-center pt-2 border-t border-gray-100 text-[11px] text-gray-500 font-medium tracking-wide">
        👥 = Group Item • 👤 = Individual Item
      </div>
    </div>
  );
}
