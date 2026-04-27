import React from 'react';
import { Quest } from '../lib/store';

interface QuestCardProps {
  quest: Quest;
  onComplete: (id: string) => void;
}

const questTypeIcons: Record<string, string> = {
  social:     '🤝',
  community:  '🌐',
  creative:   '🎨',
  connection: '✨',
  reflection: '🪞',
};

const questTypeColors: Record<string, string> = {
  social:     'rgba(34,197,94,0.1)',
  community:  'rgba(59,130,246,0.1)',
  creative:   'rgba(168,85,247,0.1)',
  connection: 'rgba(244,203,102,0.1)',
  reflection: 'rgba(249,115,22,0.1)',
};

export default function QuestCard({ quest, onComplete }: QuestCardProps) {
  const icon = questTypeIcons[quest.type] ?? '⚡';
  const bgColor = questTypeColors[quest.type] ?? 'rgba(244,203,102,0.1)';

  const timeLeft = () => {
    const diff = new Date(quest.expiresAt).getTime() - Date.now();
    if (diff <= 0) return 'Expired';
    const hours = Math.floor(diff / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    return hours > 0 ? `${hours}h ${mins}m left` : `${mins}m left`;
  };

  return (
    <div
      className={`card p-5 transition-all duration-200 ${quest.completed ? 'opacity-60' : 'hover:-translate-y-0.5'}`}
      style={{ background: quest.completed ? 'var(--color-surface-2)' : 'var(--color-surface)' }}
    >
      <div className="flex items-start gap-3">
        {/* Icon */}
        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0"
             style={{ background: bgColor }}>
          {quest.completed ? '✅' : icon}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-1">
            <h4 className={`font-semibold text-sm ${quest.completed ? 'line-through' : ''}`}
                style={{ color: 'var(--color-text)' }}>
              {quest.title}
            </h4>
            <span className="badge flex-shrink-0">+{quest.xpReward} XP</span>
          </div>
          <p className="text-sm mb-3" style={{ color: 'var(--color-text-muted)' }}>
            {quest.description}
          </p>
          <div className="flex items-center justify-between">
            <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
              ⏳ {quest.completed ? 'Completed!' : timeLeft()}
            </span>
            {!quest.completed && (
              <button
                onClick={() => onComplete(quest.id)}
                className="btn-primary text-xs px-3 py-1.5"
              >
                Complete ✓
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
