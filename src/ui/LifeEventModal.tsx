import { createPortal } from 'react-dom';
import {
  EVENT_CATEGORY_LABELS,
  I18N,
  enforceThaiBilateralSpacing,
  getAttributeLabel,
  tr,
} from '../data/i18n';
import {
  SIGNATURE_CATEGORY_LABELS,
  SIGNATURE_RARITY_STYLES,
  getSignatureMoveById,
} from '../data/signatureMovesCatalog';
import { PLAYSTYLE_TRAITS } from '../data/worldCatalog';
import { pixelAudio } from '../engine/audio';
import {
  resolveEventNarrative,
  resolveInteractiveLifeEvent,
} from '../engine/lifeEventsEngine';
import type {
  Language,
  LifeEvent,
  LifeEventChoice,
  PlayerState,
  ResolvedLifeEventResult,
  WorldState,
} from '../engine/types';
import { EventSceneIllustration } from './EventSceneIllustration';
import { usePixelFx } from './PixelFx';
import { PixelIcon } from './PixelIcon';

type LifeEventModalProps = {
  event: LifeEvent;
  resolvedResult: ResolvedLifeEventResult | null;
  player: PlayerState;
  world: WorldState;
  language: Language;
  isManagerMode?: boolean;
  onResolve: (result: ResolvedLifeEventResult) => void;
  onContinue: () => void;
};

export function LifeEventModal({
  event,
  resolvedResult,
  player,
  world,
  language,
  isManagerMode = false,
  onResolve,
  onContinue,
}: LifeEventModalProps) {
  const { emitConfetti, emitSparks, emitFloatingText } = usePixelFx();

  if (typeof document === 'undefined') return null;

  const club = world.clubs[player.contract.clubId];
  const narrative = resolveEventNarrative(event, player, world);
  const catPair = EVENT_CATEGORY_LABELS[event.category];
  const unlockedTraitObj = resolvedResult?.unlockedTrait
    ? PLAYSTYLE_TRAITS.find((t) => t.id === resolvedResult.unlockedTrait)
    : undefined;
  const unlockedSigMove = resolvedResult?.unlockedSignatureMoveId
    ? getSignatureMoveById(resolvedResult.unlockedSignatureMoveId)
    : undefined;

  const handleChoiceClick = (
    choice: LifeEventChoice,
    buttonEl: HTMLButtonElement,
  ) => {
    const rect = buttonEl.getBoundingClientRect();
    const res = resolveInteractiveLifeEvent(player, world, event, choice);

    if (res.tier === 'critical') {
      pixelAudio.playSfx('celebrate');
      emitConfetti(rect.left + rect.width / 2, rect.top);
    } else if (res.tier === 'backfire') {
      pixelAudio.playSfx('groan');
      emitSparks(rect.left + rect.width / 2, rect.top, 'rose', 7);
    } else if (res.deltaSummary.money > 0) {
      pixelAudio.playSfx('coin');
      emitFloatingText(
        rect.left + rect.width / 2,
        rect.top,
        `+$${res.deltaSummary.money.toLocaleString()}`,
        'gold',
      );
    } else {
      pixelAudio.playSfx('stamp');
      emitSparks(rect.left + rect.width / 2, rect.top, 'emerald', 6);
    }

    onResolve(res);
  };

  const deltaChips: {
    key: string;
    labelEn: string;
    labelTh: string;
    val: number;
    isMoney?: boolean;
  }[] = resolvedResult
    ? [
        {
          key: 'money',
          labelEn: 'Funds',
          labelTh: 'เงินทุน',
          val: resolvedResult.deltaSummary.money,
          isMoney: true,
        },
        {
          key: 'morale',
          labelEn: 'Morale',
          labelTh: 'กำลังใจ',
          val: resolvedResult.deltaSummary.morale,
        },
        {
          key: 'energy',
          labelEn: 'Energy',
          labelTh: 'พลังงาน',
          val: resolvedResult.deltaSummary.energy,
        },
        {
          key: 'discipline',
          labelEn: 'Discipline',
          labelTh: 'วินัย',
          val: resolvedResult.deltaSummary.discipline,
        },
        {
          key: 'fame',
          labelEn: 'Fame',
          labelTh: 'ชื่อเสียง',
          val: resolvedResult.deltaSummary.fame,
        },
        {
          key: 'managerTrust',
          labelEn: isManagerMode ? 'Board Confidence' : 'Coach Trust',
          labelTh: isManagerMode ? 'ความเชื่อมั่นบอร์ด' : 'ไว้ใจโค้ช',
          val: resolvedResult.deltaSummary.managerTrust,
        },
        {
          key: 'fanApproval',
          labelEn: 'Fans',
          labelTh: 'แฟนบอล',
          val: resolvedResult.deltaSummary.fanApproval,
        },
        {
          key: 'integrity',
          labelEn: 'Integrity',
          labelTh: 'ความซื่อสัตย์',
          val: resolvedResult.deltaSummary.integrity,
        },
        {
          key: 'familyBond',
          labelEn: 'Family',
          labelTh: 'ครอบครัว',
          val: resolvedResult.deltaSummary.familyBond,
        },
      ].filter((d) => d.val !== 0)
    : [];

  if (
    resolvedResult?.teammateBondDelta &&
    resolvedResult.teammateBondDelta !== 0
  ) {
    const mateName = resolvedResult.teammateName ?? tr(language, 'Squad', 'เพื่อนร่วมทีม');
    deltaChips.push({
      key: 'teammateBond',
      labelEn: `Bond (${mateName})`,
      labelTh: enforceThaiBilateralSpacing(`ความสัมพันธ์ (${mateName})`),
      val: resolvedResult.teammateBondDelta,
    });
  }

  if (resolvedResult?.attributeDeltas) {
    for (const [attrKey, val] of Object.entries(resolvedResult.attributeDeltas)) {
      if (!val) continue;
      deltaChips.push({
        key: `attr_${attrKey}`,
        labelEn: getAttributeLabel(attrKey, 'en'),
        labelTh: getAttributeLabel(attrKey, 'th'),
        val,
      });
    }
  }

  const primaryColor = club?.primaryColor ?? '#1d4ed8';
  const accentColor = club?.accentColor ?? '#fbbf24';

  return createPortal(
    <div
      className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-[1px] flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#0b101d] border-2 border-amber-400/75 shadow-[0_0_0_2px_#04070e,0_12px_36px_rgba(0,0,0,0.85)] animate-modal-in">
        {/* Top Club Gradient Accent Ribbon */}
        <div
          className="h-2 w-full"
          style={{
            background: `linear-gradient(90deg, ${primaryColor} 0%, ${accentColor} 50%, ${primaryColor} 100%)`,
          }}
        />

        <div className="p-3.5 sm:p-5 space-y-3.5">
          {/* Header & Category Ribbons */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-700/80 pb-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="bg-slate-900 border border-amber-400/60 p-1.5 shrink-0">
                <PixelIcon id={event.icon} size={18} />
              </div>
              <h2 className="text-sm sm:text-base font-bold text-amber-300 leading-snug">
                {tr(language, narrative.titleEn, narrative.titleTh)}
              </h2>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[10px] font-bold bg-slate-900 text-sky-200 border border-sky-400/45 px-2 py-0.5">
                {tr(language, catPair.en, catPair.th)}
              </span>
              {(event.stageTag === 'chain' || event.chainId) && (
                <span className="text-[10px] font-bold bg-amber-400 text-slate-950 px-2 py-0.5">
                  {event.chainStage
                    ? tr(
                        language,
                        `STORY ARC ${event.chainStage}/3`,
                        enforceThaiBilateralSpacing(`เนื้อเรื่องต่อเนื่อง ${event.chainStage}/3`),
                      )
                    : tr(language, 'STORY ARC', 'เนื้อเรื่องต่อเนื่อง')}
                </span>
              )}
            </div>
          </div>

          {/* 16-bit Illustrated Pixel Scene Banner */}
          <div className="pixel-well p-1">
            <EventSceneIllustration
              event={event}
              player={player}
              world={world}
              language={language}
              outcomeTier={resolvedResult?.tier}
              isManagerMode={isManagerMode}
            />
          </div>

          {!resolvedResult ? (
            <>
              {/* Story Body */}
              <div className="pixel-panel-dark p-3.5 border border-slate-700/80">
                <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
                  {tr(language, narrative.bodyEn, narrative.bodyTh)}
                </p>
              </div>

              {/* Pure Narrative Choices (Zero DC, Zero %, Zero Risk/Reward Spoilers) */}
              <div className="space-y-2">
                {event.choices.map((choice) => (
                  <button
                    key={choice.id}
                    type="button"
                    onMouseEnter={() => pixelAudio.playSfx('hover')}
                    onFocus={() => pixelAudio.playSfx('hover')}
                    onClick={(e) => handleChoiceClick(choice, e.currentTarget)}
                    className="w-full pixel-btn pixel-btn-slate text-left px-3.5 py-3 flex items-start gap-2.5 group transition-transform active:translate-y-[1px]"
                  >
                    <span className="mt-1 w-2 h-2 bg-amber-400 shrink-0 group-hover:bg-emerald-300" />
                    <span className="text-xs sm:text-sm font-bold text-white leading-snug">
                      {tr(language, choice.labelEn, choice.labelTh)}
                    </span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="space-y-3">
              {/* Outcome Stamp Reveal */}
              <div
                className={`p-3 border-2 flex items-center justify-between gap-2 ${
                  resolvedResult.tier === 'critical'
                    ? 'pixel-panel-gold'
                    : resolvedResult.tier === 'backfire'
                      ? 'bg-rose-950/85 border-rose-500'
                      : 'pixel-panel-emerald'
                }`}
              >
                <div className="flex items-center gap-2">
                  <PixelIcon
                    id={
                      resolvedResult.tier === 'critical'
                        ? 'crown'
                        : resolvedResult.tier === 'backfire'
                          ? 'lightning'
                          : 'check'
                    }
                    size={16}
                  />
                  <span className="font-pixel text-[11px] sm:text-xs text-white tracking-wide">
                    {resolvedResult.tier === 'critical'
                      ? tr(language, I18N.outcomeCritical.en, I18N.outcomeCritical.th)
                      : resolvedResult.tier === 'backfire'
                        ? tr(language, I18N.outcomeBackfire.en, I18N.outcomeBackfire.th)
                        : tr(language, I18N.outcomeSuccess.en, I18N.outcomeSuccess.th)}
                  </span>
                </div>
              </div>

              {/* Outcome Narrative */}
              <div className="pixel-panel-dark p-3.5 border border-slate-700/80">
                <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
                  {tr(language, resolvedResult.narrativeEn, resolvedResult.narrativeTh)}
                </p>
              </div>

              {/* Color-Coded Delta Pills */}
              {deltaChips.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {deltaChips.map((d) => (
                    <span
                      key={d.key}
                      className={`text-[11px] font-bold px-2.5 py-1 border tabular-nums ${
                        d.val > 0
                          ? 'bg-emerald-950/90 text-emerald-200 border-emerald-500/50'
                          : 'bg-rose-950/90 text-rose-200 border-rose-500/50'
                      }`}
                    >
                      {tr(language, d.labelEn, d.labelTh)}{' '}
                      {d.isMoney
                        ? `${d.val > 0 ? '+' : '-'}$${Math.abs(d.val).toLocaleString()}`
                        : `${d.val > 0 ? '+' : ''}${d.val}`}
                    </span>
                  ))}
                </div>
              )}

              {/* Unlocked Trait Highlight */}
              {unlockedTraitObj && (
                <div className="pixel-panel-gold p-2.5 flex items-center gap-2 text-xs font-bold text-amber-200">
                  <PixelIcon id={unlockedTraitObj.icon} size={18} />
                  <span>
                    {tr(
                      language,
                      `New Signature Trait Unlocked: ${unlockedTraitObj.nameEn}!`,
                      enforceThaiBilateralSpacing(
                        `ปลดล็อกทักษะประจำตัวใหม่: ${unlockedTraitObj.nameTh}!`,
                      ),
                    )}
                  </span>
                </div>
              )}

              {/* Unlocked Signature Move Highlight */}
              {unlockedSigMove && (() => {
                const catMeta = SIGNATURE_CATEGORY_LABELS[unlockedSigMove.category];
                const rarMeta = SIGNATURE_RARITY_STYLES[unlockedSigMove.rarity];
                return (
                  <div className={`${rarMeta.panelClass} ${rarMeta.glowClass} p-3 flex items-center gap-2.5`}>
                    <PixelIcon id={catMeta.icon} size={22} className="shrink-0" />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 border ${rarMeta.badgeClass}`}>
                          {tr(language, rarMeta.labelEn, rarMeta.labelTh)}
                        </span>
                        <span className="text-[10px] font-bold text-amber-300">
                          {tr(language, 'NEW SIGNATURE MOVE!', 'ปลดล็อกท่าไม้ตายใหม่!')}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm font-bold text-white truncate">
                        {tr(language, unlockedSigMove.nameEn, unlockedSigMove.nameTh)}
                      </p>
                      <p className="text-[11px] text-slate-200 leading-snug">
                        {tr(language, unlockedSigMove.descriptionEn, unlockedSigMove.descriptionTh)}
                      </p>
                    </div>
                  </div>
                );
              })()}

              {/* Continue Button */}
              <button
                type="button"
                onMouseEnter={() => pixelAudio.playSfx('hover')}
                onClick={() => {
                  pixelAudio.playSfx('click');
                  onContinue();
                }}
                className="w-full pixel-btn pixel-btn-emerald py-2.5 text-xs sm:text-sm font-bold"
              >
                {isManagerMode
                  ? tr(language, 'Return to Touchline HQ', 'กลับสู่ศูนย์บัญชาการผู้จัดการทีม')
                  : tr(language, 'Continue Career', 'ดำเนินการต่อ')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
