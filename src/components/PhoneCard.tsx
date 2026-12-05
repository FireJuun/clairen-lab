import { useLabStore } from '../store/useLabStore';
import type { RivalMatchupDossier } from '../types/matchup';
import { MarkdownLinkText } from './MarkdownLinkText';

interface PreSetRule {
  key: 'n' | 'k' | 's';
  badge: string;
  badgeCls: string;
  accentBarCls: string;
  contextLabel: string;
  text: string;
}

export function PhoneCard({ rival }: { rival: RivalMatchupDossier }) {
  const phoneCardOpen = useLabStore((s) => s.phoneCardOpen);
  const setPhoneCardOpen = useLabStore((s) => s.setPhoneCardOpen);

  const rules: PreSetRule[] = [
    {
      key: 'n',
      badge: 'NEUTRAL',
      badgeCls: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30',
      accentBarCls: 'border-l-emerald-400/70',
      contextLabel: 'Neutral',
      text: rival.phoneCard.n,
    },
    {
      key: 'k',
      badge: 'KILL / EDGEGUARD',
      badgeCls: 'bg-amber-500/10 text-amber-400 border border-amber-500/30',
      accentBarCls: 'border-l-amber-400/70',
      contextLabel: 'Kill / Edgeguard',
      text: rival.phoneCard.k,
    },
    {
      key: 's',
      badge: 'SURVIVAL / DI',
      badgeCls: 'bg-rose-500/10 text-rose-400 border border-rose-500/30',
      accentBarCls: 'border-l-rose-400/70',
      contextLabel: '#1 Survival / DI',
      text: rival.phoneCard.s,
    },
  ];

  return (
    <details
      className="lab-accordion bg-gradient-to-br from-cyan-950/50 via-slate-900 to-slate-950 border border-cyan-500/45 rounded-2xl overflow-hidden shadow-lg"
      open={phoneCardOpen}
      onToggle={(e) => setPhoneCardOpen((e.currentTarget as HTMLDetailsElement).open)}
    >
      <summary className="w-full min-h-[46px] sm:min-h-[50px] px-3.5 sm:px-4 py-2 sm:py-2.5 flex items-center justify-between gap-2 hover:bg-cyan-950/35 transition text-left select-none">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-extrabold uppercase tracking-wider text-cyan-300">
            ⚡ 10-Second Pre-Set Card
          </span>
          <span className="hidden sm:inline font-mono text-[11px] text-slate-400">
            · 3 rules between games
          </span>
        </div>
        <svg
          className="accordion-chevron w-5 h-5 text-cyan-300/80 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </summary>

      <div className="px-3 sm:px-4 pb-3 sm:pb-3.5 pt-2 border-t border-cyan-500/20 space-y-2 max-h-[56dvh] sm:max-h-none overflow-y-auto thin-scroll">
        {rules.map((rule) => (
          <div
            key={rule.key}
            className={`bg-slate-950/70 border border-slate-800/85 border-l-2 ${rule.accentBarCls} rounded-xl px-3 py-2 sm:py-2.5 flex flex-col sm:flex-row sm:items-start gap-1.5 sm:gap-3`}
          >
            <span
              className={`inline-flex items-center justify-center self-start font-mono text-[10.5px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md shrink-0 sm:w-[144px] sm:mt-0.5 ${rule.badgeCls}`}
            >
              {rule.badge}
            </span>
            <p className="text-[13.5px] sm:text-sm font-sans text-slate-50 leading-relaxed min-w-0 flex-1">
              <MarkdownLinkText
                text={rule.text}
                contextTitle={`${rival.name} · 10-Sec ${rule.contextLabel}`}
              />
            </p>
          </div>
        ))}
      </div>
    </details>
  );
}
