import React from 'react';
import Link from 'next/link';

interface CommunityCardProps {
  id: string;
  name: string;
  description?: string;
  headerImage?: string;
  adminCodeName?: string;
  memberCount: number;
  entryQuestions?: string[];
  className?: string;
}

export default function CommunityCard({
  id,
  name,
  description,
  headerImage,
  adminCodeName,
  memberCount,
  entryQuestions = [],
  className = '',
}: CommunityCardProps) {
  return (
    <Link href={`/communities/${id}`}>
      <div className={`card overflow-hidden cursor-pointer hover:-translate-y-1 transition-all duration-200 ${className}`}>
        {/* Header image */}
        <div className="h-24 relative overflow-hidden"
             style={{ background: headerImage ? undefined : 'linear-gradient(135deg, #2D1B69, #F4CB66)' }}>
          {headerImage && (
            <img src={headerImage} alt={name} className="w-full h-full object-cover" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
          <div className="absolute bottom-2 left-3">
            <span className="badge text-xs">{memberCount} members</span>
          </div>
        </div>

        {/* Content */}
        <div className="p-4">
          <h3 className="font-semibold text-base mb-1" style={{ color: 'var(--color-text)' }}>
            {name}
          </h3>
          {description && (
            <p className="text-sm line-clamp-2 mb-3" style={{ color: 'var(--color-text-muted)' }}>
              {description}
            </p>
          )}

          <div className="flex items-center justify-between">
            {adminCodeName && (
              <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                by {adminCodeName}
              </span>
            )}
            {entryQuestions.length > 0 && (
              <span className="text-xs px-2 py-0.5 rounded-full"
                    style={{ background: 'rgba(244,203,102,0.1)', color: 'var(--color-primary)' }}>
                🔑 Entry required
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
