import React, { useMemo } from 'react';
import { BookOpen, Shield, Swords, Table2, Video } from 'lucide-react';
import type { MatchupLinks } from '../types/matchup';

interface QuickLinkItem {
  key: keyof MatchupLinks;
  label: string;
  url: string;
  accentCls: string;
  icon: React.ReactNode;
}

export function MatchupQuickLinks({
  links,
  rivalName,
}: {
  links?: MatchupLinks;
  rivalName: string;
}) {
  const items = useMemo<QuickLinkItem[]>(() => {
    if (!links) return [];
    const list: QuickLinkItem[] = [];

    if (links.dragdownCharacter?.trim()) {
      list.push({
        key: 'dragdownCharacter',
        label: `Dragdown · ${rivalName}`,
        url: links.dragdownCharacter.trim(),
        accentCls: 'text-sky-300 border-sky-500/35 hover:border-sky-400/70 hover:bg-sky-500/10',
        icon: <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      });
    }

    if (links.dragdownCounterplay?.trim()) {
      list.push({
        key: 'dragdownCounterplay',
        label: 'Counterplay',
        url: links.dragdownCounterplay.trim(),
        accentCls:
          'text-cyan-300 border-cyan-500/35 hover:border-cyan-400/70 hover:bg-cyan-500/10',
        icon: <Swords className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      });
    }

    if (links.vods?.trim()) {
      list.push({
        key: 'vods',
        label: 'VODs',
        url: links.vods.trim(),
        accentCls:
          'text-purple-300 border-purple-500/35 hover:border-purple-400/70 hover:bg-purple-500/10',
        icon: <Video className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      });
    }

    if (links.throwRoutesSheet?.trim()) {
      list.push({
        key: 'throwRoutesSheet',
        label: 'Throws',
        url: links.throwRoutesSheet.trim(),
        accentCls:
          'text-emerald-300 border-emerald-500/35 hover:border-emerald-400/70 hover:bg-emerald-500/10',
        icon: <Table2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      });
    }

    if (links.shieldExplodeSheet?.trim()) {
      list.push({
        key: 'shieldExplodeSheet',
        label: 'OoS',
        url: links.shieldExplodeSheet.trim(),
        accentCls:
          'text-amber-300 border-amber-500/35 hover:border-amber-400/70 hover:bg-amber-500/10',
        icon: <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      });
    }

    return list;
  }, [links, rivalName]);

  if (!items.length) return null;

  return (
    <div
      aria-label={`${rivalName} Sources`}
      className="flex flex-wrap items-center gap-1.5"
    >
      {items.map((item) => (
        <a
          key={item.key}
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`min-h-[34px] px-2.5 rounded-xl bg-slate-950/90 border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition ${item.accentCls}`}
        >
          {item.icon}
          <span>{item.label}</span>
        </a>
      ))}
    </div>
  );
}
