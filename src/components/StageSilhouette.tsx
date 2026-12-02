import type { StageId } from '../types/matchup';

export function StageSilhouette({
  stageId,
  active,
}: {
  stageId: StageId;
  active: boolean;
}) {
  const base = active ? '#38bdf8' : '#475569';
  const wall = active ? '#1e3a5f' : '#334155';
  const plat = active ? '#67e8f9' : '#22d3ee';

  const renderLayout = () => {
    switch (stageId) {
      case 'af':
        return (
          <>
            <rect x="14" y="21" width="62" height="5" rx="1.5" fill={base} />
            <rect x="33" y="10" width="24" height="2.6" rx="1" fill={plat} />
          </>
        );
      case 'gd':
        return (
          <>
            <rect x="14" y="21" width="62" height="5" rx="1.5" fill={base} />
            <rect x="16" y="12" width="18" height="2.6" rx="1" fill={plat} />
            <rect x="56" y="12" width="18" height="2.6" rx="1" fill={plat} />
          </>
        );
      case 'hd':
        return (
          <>
            <rect x="14" y="21" width="62" height="5" rx="1.5" fill={base} />
            <rect x="16" y="13" width="17" height="2.3" rx="1" fill={plat} />
            <rect x="57" y="13" width="17" height="2.3" rx="1" fill={plat} />
            <rect x="36" y="6" width="18" height="2.3" rx="1" fill={plat} />
          </>
        );
      case 'jv':
        return (
          <>
            <rect x="14" y="21" width="62" height="5" rx="1.5" fill={base} />
            <rect x="20" y="13" width="26" height="2.6" rx="1" fill={plat} />
            <rect x="56" y="8" width="14" height="2.3" rx="1" fill={plat} />
          </>
        );
      case 'mr':
        return (
          <>
            <rect x="16" y="20" width="58" height="9" rx="1" fill={wall} />
            <rect x="16" y="20" width="58" height="3" fill={base} />
            <rect x="20" y="11" width="18" height="2.3" rx="1" fill={plat} />
            <rect x="52" y="11" width="18" height="2.3" rx="1" fill={plat} />
          </>
        );
      case 'fc':
        return (
          <>
            <rect x="8" y="21" width="74" height="5" rx="1.5" fill={base} />
            <rect x="25" y="14" width="14" height="2.1" rx="1" fill={plat} />
            <rect x="51" y="14" width="14" height="2.1" rx="1" fill={plat} />
            <rect x="10" y="7" width="14" height="2.1" rx="1" fill={plat} />
            <rect x="66" y="7" width="14" height="2.1" rx="1" fill={plat} />
          </>
        );
      case 'hh':
        return (
          <>
            <rect x="10" y="21" width="70" height="4.5" rx="1.5" fill={base} />
            <rect x="13" y="12" width="16" height="2.3" rx="1" fill={plat} />
            <rect x="37" y="12" width="16" height="2.3" rx="1" fill={plat} />
            <rect x="61" y="12" width="16" height="2.3" rx="1" fill={plat} />
          </>
        );
      case 'mp':
        return (
          <>
            <rect x="12" y="21" width="66" height="5" rx="1.5" fill={base} />
            <rect x="13" y="14" width="14" height="2.1" rx="1" fill={plat} />
            <rect x="63" y="14" width="14" height="2.1" rx="1" fill={plat} />
            <rect x="28" y="7" width="14" height="2.1" rx="1" fill={plat} />
            <rect x="48" y="7" width="14" height="2.1" rx="1" fill={plat} />
          </>
        );
      case 'rw':
        return (
          <>
            <rect x="12" y="20" width="66" height="9" rx="1" fill={wall} />
            <rect x="12" y="20" width="66" height="3" fill={base} />
            <rect x="14" y="12" width="16" height="2.3" rx="1" fill={plat} />
            <rect x="60" y="12" width="16" height="2.3" rx="1" fill={plat} />
          </>
        );
      case 'tp':
        return (
          <>
            <rect x="16" y="21" width="58" height="5" rx="1.5" fill={base} />
            <rect x="18" y="12" width="18" height="2.3" rx="1" fill={plat} />
            <rect x="54" y="12" width="18" height="2.3" rx="1" fill={plat} />
          </>
        );
    }
  };

  return (
    <svg className="w-full max-w-[80px] h-7 shrink-0" viewBox="0 0 90 30" fill="none" aria-hidden="true">
      {renderLayout()}
    </svg>
  );
}
