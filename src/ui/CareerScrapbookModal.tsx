import { useState } from 'react';
import { createPortal } from 'react-dom';
import { enforceThaiBilateralSpacing, tr } from '../data/i18n';
import { pixelAudio } from '../engine/audio';
import { getScrapbookKindLabel } from '../engine/scrapbookEngine';
import type { Language, PlayerState, ScrapbookMomentKind } from '../engine/types';
import { PixelIcon } from './PixelIcon';
import { PolaroidSnapshot } from './PolaroidSnapshot';

type CareerScrapbookModalProps = {
  open: boolean;
  language: Language;
  player: PlayerState;
  onClose: () => void;
};

const ALL_MILESTONE_KINDS: ScrapbookMomentKind[] = [
  'pro_debut',
  'first_goal_or_clean_sheet',
  'first_major_trophy',
  'squad_celebration',
  'golden_award',
  'injury_comeback',
  'farewell_retirement',
];

export function CareerScrapbookModal({
  open,
  language,
  player,
  onClose,
}: CareerScrapbookModalProps) {
  const entries = player.scrapbook ?? [];
  const [selectedId, setSelectedId] = useState<string | null>(
    entries.length > 0 ? entries[entries.length - 1]!.id : null,
  );

  if (!open || typeof document === 'undefined') return null;

  const selectedEntry =
    entries.find((e) => e.id === selectedId) ??
    (entries.length > 0 ? entries[entries.length - 1]! : null);

  const capturedKinds = new Set(entries.map((e) => e.kind));
  const capturedKindCount = ALL_MILESTONE_KINDS.filter((k) => capturedKinds.has(k)).length;

  return createPortal(
    <div
      className="fixed inset-0 z-[63] bg-black/85 backdrop-blur-[1px] flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      {/* 16-Bit Leather-Bound Album Frame */}
      <div className="pixel-panel animate-modal-in w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden bg-[#2b1d14] border-4 border-[#926c44] shadow-[0_22px_64px_rgba(2,6,23,0.96)]">
        {/* Leather Stitched Top Spine */}
        <div className="bg-[#3d281b] border-b-2 border-[#c29760] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="bg-amber-400 text-slate-950 border-2 border-slate-950 p-1.5 shrink-0">
              <PixelIcon id="camera" size={18} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-amber-200 truncate">
                {tr(
                  language,
                  `${player.name}'s 16-Bit Career Polaroid Scrapbook`,
                  enforceThaiBilateralSpacing(`สมุดภาพความทรงจำ Polaroid 16-bit ของ ${player.name}`),
                )}
              </h2>
              <p className="text-[11px] text-amber-100/80 tabular-nums">
                {tr(
                  language,
                  `${entries.length} Polaroid Snapshots · ${capturedKindCount}/7 Milestone Types Captured`,
                  enforceThaiBilateralSpacing(
                    `บันทึกแล้ว ${entries.length} ภาพ · ครบ ${capturedKindCount}/7 หมวดความทรงจำหลัก`,
                  ),
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              pixelAudio.playSfx('click');
              onClose();
            }}
            className="pixel-btn pixel-btn-gold text-slate-950 px-3 py-1.5 text-xs font-bold shrink-0"
          >
            {tr(language, 'Close Album', 'ปิดสมุดภาพ')}
          </button>
        </div>

        {/* Album Corkboard Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-4 bg-[#1c130d]">
          {/* Milestone Progress Strip */}
          <div className="flex flex-wrap gap-1.5">
            {ALL_MILESTONE_KINDS.map((kind) => {
              const unlocked = capturedKinds.has(kind);
              return (
                <span
                  key={kind}
                  className={`px-2 py-0.5 text-[10px] font-bold border ${
                    unlocked
                      ? 'bg-emerald-950/90 border-emerald-400 text-emerald-200'
                      : 'bg-slate-950/75 border-slate-700 text-slate-500'
                  }`}
                >
                  {unlocked ? '[OK] ' : ''}
                  {getScrapbookKindLabel(kind, language)}
                </span>
              );
            })}
          </div>

          {entries.length === 0 ? (
            <div className="bg-[#2a1d15] border-2 border-[#6e5034] p-6 text-center space-y-2">
              <p className="text-sm font-bold text-amber-200">
                {tr(
                  language,
                  'Your Career Album Awaits Its First Polaroid!',
                  'สมุดภาพความทรงจำกำลังรอภาพ Polaroid ใบแรกของคุณ!',
                )}
              </p>
              <p className="text-xs text-amber-100/75 max-w-lg mx-auto leading-relaxed">
                {tr(
                  language,
                  'Play your pro debut, score your first goal or keep a clean sheet, lift major silverware, recover from injury, or retire to auto-capture permanent 16-bit Polaroids.',
                  'ลงเล่นนัดประเดิมสนาม ยิงประตูแรกหรือเก็บคลีนชีต ชูถ้วยแชมป์ใหญ่ คัมแบ็กจากอาการเจ็บ หรือแขวนสตั๊ดเพื่อเก็บภาพความทรงจำถาวร',
                )}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* Featured Selected Polaroid Inspection Frame */}
              <div className="lg:col-span-5 space-y-2">
                {selectedEntry && (
                  <>
                    <PolaroidSnapshot entry={selectedEntry} language={language} size="lg" />
                    <div className="bg-[#2c1f16] border border-[#7b5839] p-2.5 text-[11px] text-amber-100/90 space-y-1">
                      <div className="flex items-center justify-between gap-2 font-bold text-amber-300 tabular-nums">
                        <span>
                          {tr(language, 'Age at Capture', 'อายุตอนถ่าย')}: {selectedEntry.age}
                        </span>
                        {selectedEntry.opponentName && (
                          <span>
                            vs{' '}
                            {language === 'th'
                              ? selectedEntry.opponentNameTh || selectedEntry.opponentName
                              : selectedEntry.opponentName}
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-amber-200/75">
                        {tr(
                          language,
                          'Permanent career keepsake saved to your Hall of Fame legacy.',
                          'ภาพความทรงจำถาวรที่จะถูกเก็บรักษาไว้ตลอดเส้นทางค้าแข้งและหลังแขวนสตั๊ด',
                        )}
                      </p>
                    </div>
                  </>
                )}
              </div>

              {/* Scrapbook Pinboard Grid */}
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-h-[58vh] overflow-y-auto pr-1 pt-2">
                {entries.map((entry) => (
                  <PolaroidSnapshot
                    key={entry.id}
                    entry={entry}
                    language={language}
                    size="sm"
                    selected={selectedEntry?.id === entry.id}
                    onClick={() => {
                      pixelAudio.playSfx('click');
                      setSelectedId(entry.id);
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
