import { useMemo, useState } from 'react';
import { I18N, tr } from '../../data/i18n';
import {
  EYE_COLORS,
  HAIR_PALETTES,
  NATIONS,
  SKIN_PALETTES,
  TACTICAL_ROLE_ARCHETYPES,
} from '../../data/worldCatalog';
import { pixelAudio } from '../../engine/audio';
import { generateRandomSeed } from '../../engine/prng';
import type {
  AppearanceConfig,
  BirthDestiny,
  Gender,
  Language,
  PortraitExpression,
  PositionGroup,
} from '../../engine/types';
import {
  GROUP_DEFAULT_ROLE,
  rollBirthDestiny,
  rollRandomAppearance,
} from '../../engine/worldGen';
import { AnimatedNumber, usePixelFx } from '../PixelFx';
import { PixelIcon } from '../PixelIcon';
import { APPEARANCE_LIMITS, PixelNationCrest, PixelPortrait } from '../PixelPortrait';

type CreatePlayerPageProps = {
  language: Language;
  onBack: () => void;
  onStartCareer: (params: {
    name: string;
    gender: Gender;
    preferredPosition: PositionGroup;
    appearance: AppearanceConfig;
    birth: BirthDestiny;
  }) => void;
};

const POSITIONS: { id: PositionGroup; en: string; th: string }[] = [
  { id: 'FWD', en: 'Forward (ST / LW / RW)', th: 'กองหน้า (ST / LW / RW)' },
  { id: 'AM', en: 'Attacking Mid (CAM)', th: 'กองกลางตัวรุก (CAM)' },
  { id: 'CM', en: 'Central Mid (CM)', th: 'กองกลาง (CM)' },
  { id: 'DM', en: 'Defensive Mid (CDM)', th: 'กองกลางตัวรับ (CDM)' },
  { id: 'DEF', en: 'Defender (CB / LB / RB)', th: 'กองหลัง (CB / LB / RB)' },
  { id: 'GK', en: 'Goalkeeper (GK)', th: 'ผู้รักษาประตู (GK)' },
];

const PREVIEW_MOODS: { id: PortraitExpression; en: string; th: string }[] = [
  { id: 'determined', en: 'Focused', th: 'มุ่งมั่น' },
  { id: 'confident', en: 'Confident', th: 'มั่นใจ' },
  { id: 'cheerful', en: 'Cheerful', th: 'ยิ้มแย้ม' },
  { id: 'fierce', en: 'Fierce', th: 'ดุดัน' },
  { id: 'stoic', en: 'Stoic', th: 'สุขุม' },
];

export function CreatePlayerPage({
  language,
  onBack,
  onStartCareer,
}: CreatePlayerPageProps) {
  const [name, setName] = useState('Kittipong Star');
  const [gender, setGender] = useState<Gender>('male');
  const [preferredPosition, setPreferredPosition] = useState<PositionGroup>('FWD');
  const [seed, setSeed] = useState(() => generateRandomSeed(1));
  const [rerollCount, setRerollCount] = useState(0);
  const [lookRolls, setLookRolls] = useState(1);
  const [previewMood, setPreviewMood] = useState<PortraitExpression>('determined');
  const [appearance, setAppearance] = useState<AppearanceConfig>({
    faceShape: 0,
    skinTone: 2,
    hairStyle: 1,
    hairColor: 0,
    facialHair: 0,
    eyebrowStyle: 0,
    eyeShape: 0,
    eyeColor: 0,
    marking: 0,
    accessory: 0,
    kitStyle: 0,
  });

  // Strictly determined by World Seed — ZERO manual selection for birth nation/tier/wealth/frame/potential
  const birth = useMemo(() => rollBirthDestiny(seed), [seed]);
  const nation = NATIONS.find((n) => n.id === birth.nationId) ?? NATIONS[0]!;
  const archetype = TACTICAL_ROLE_ARCHETYPES[GROUP_DEFAULT_ROLE[preferredPosition]];
  const { emitSparks, emitFloatingText, emitConfetti } = usePixelFx();

  const handleRerollDestiny = (e: React.MouseEvent<HTMLButtonElement>) => {
    pixelAudio.playSfx('reroll');
    const rect = e.currentTarget.getBoundingClientRect();
    emitSparks(rect.left + rect.width / 2, rect.top + rect.height / 2, 'gold', 7);
    emitFloatingText(
      rect.left + rect.width / 2,
      rect.top,
      tr(language, 'Destiny Rerolled!', 'สุ่มชะตาใหม่แล้ว!'),
      'gold',
    );
    const nextCount = rerollCount + 1;
    setRerollCount(nextCount);
    setSeed(generateRandomSeed(nextCount));
  };

  const handleRandomizeLook = (e: React.MouseEvent<HTMLButtonElement>) => {
    pixelAudio.playSfx('reroll');
    const rect = e.currentTarget.getBoundingClientRect();
    emitSparks(rect.left + rect.width / 2, rect.top + rect.height / 2, 'sky', 6);
    const nextRoll = lookRolls + 1;
    setLookRolls(nextRoll);
    setAppearance(rollRandomAppearance(`${seed}::LOOK-${nextRoll}`, gender));
  };

  const wealthLabel = tr(
    language,
    I18N[`wealth_${birth.familyWealth}`].en,
    I18N[`wealth_${birth.familyWealth}`].th,
  );
  const footLabel = tr(
    language,
    I18N[`foot_${birth.foot}`].en,
    I18N[`foot_${birth.foot}`].th,
  );
  const buildLabel = tr(
    language,
    I18N[`build_${birth.build}`].en,
    I18N[`build_${birth.build}`].th,
  );

  const cycleField = (field: keyof AppearanceConfig, max: number, delta: number) => {
    pixelAudio.playSfx('click');
    setAppearance((prev) => {
      const current = prev[field] ?? 0;
      return {
        ...prev,
        [field]: (current + delta + max) % max,
      };
    });
  };

  const studioControls: {
    key: keyof AppearanceConfig;
    max: number;
    label: string;
    swatch?: string;
  }[] = [
    {
      key: 'faceShape',
      max: APPEARANCE_LIMITS.faceShape,
      label: tr(language, I18N.faceShape.en, I18N.faceShape.th),
    },
    {
      key: 'skinTone',
      max: APPEARANCE_LIMITS.skinTone,
      label: tr(language, I18N.skinTone.en, I18N.skinTone.th),
      swatch: SKIN_PALETTES[(appearance.skinTone ?? 0) % SKIN_PALETTES.length]?.base,
    },
    {
      key: 'hairStyle',
      max: APPEARANCE_LIMITS.hairStyle,
      label: tr(language, I18N.hairStyle.en, I18N.hairStyle.th),
    },
    {
      key: 'hairColor',
      max: APPEARANCE_LIMITS.hairColor,
      label: tr(language, I18N.hairColor.en, I18N.hairColor.th),
      swatch: HAIR_PALETTES[(appearance.hairColor ?? 0) % HAIR_PALETTES.length]?.base,
    },
    {
      key: 'eyebrowStyle',
      max: APPEARANCE_LIMITS.eyebrowStyle,
      label: tr(language, I18N.eyebrowStyle.en, I18N.eyebrowStyle.th),
    },
    {
      key: 'eyeShape',
      max: APPEARANCE_LIMITS.eyeShape,
      label: tr(language, I18N.eyeShape.en, I18N.eyeShape.th),
    },
    {
      key: 'eyeColor',
      max: APPEARANCE_LIMITS.eyeColor,
      label: tr(language, I18N.eyeColor.en, I18N.eyeColor.th),
      swatch: EYE_COLORS[(appearance.eyeColor ?? 0) % EYE_COLORS.length],
    },
    {
      key: 'facialHair',
      max: APPEARANCE_LIMITS.facialHair,
      label: tr(language, I18N.facialHair.en, I18N.facialHair.th),
    },
    {
      key: 'marking',
      max: APPEARANCE_LIMITS.marking,
      label: tr(language, I18N.marking.en, I18N.marking.th),
    },
    {
      key: 'accessory',
      max: APPEARANCE_LIMITS.accessory,
      label: tr(language, I18N.accessory.en, I18N.accessory.th),
    },
    {
      key: 'kitStyle',
      max: APPEARANCE_LIMITS.kitStyle,
      label: tr(language, I18N.kitStyle.en, I18N.kitStyle.th),
    },
  ];

  return (
    <div className="min-h-screen py-6 px-3 sm:px-6 max-w-6xl mx-auto space-y-5">
      {/* Header */}
      <div className="pixel-panel px-4 py-3 pr-14 sm:pr-32 flex flex-wrap items-center justify-between gap-2 sm:gap-3 overflow-hidden">
        <button
          type="button"
          onClick={() => {
            pixelAudio.playSfx('click');
            onBack();
          }}
          className="pixel-btn pixel-btn-slate px-3 py-2 text-xs font-bold flex items-center gap-1.5"
        >
          <PixelIcon id="arrow_left" size={14} />
          <span>{tr(language, 'Back', 'ย้อนกลับ')}</span>
        </button>
        <h1 className="text-lg sm:text-2xl font-bold text-amber-300 truncate drop-shadow-[0_2px_0_rgba(4,9,23,0.9)]">
          {tr(language, I18N.createTitle.en, I18N.createTitle.th)}
        </h1>
      </div>

      {/* Prominent Gold-Bordered Focal Plaque */}
      <section className="pixel-panel-gold p-4 sm:p-5 text-center flex flex-col sm:flex-row items-center justify-center gap-3">
        <span className="animate-float-bob shrink-0">
          <PixelIcon id="plaque" size={28} />
        </span>
        <p className="text-sm sm:text-lg font-bold text-amber-100 leading-relaxed drop-shadow-[0_2px_0_rgba(0,0,0,0.65)]">
          {tr(language, I18N.birthrightPlaque.en, I18N.birthrightPlaque.th)}
        </p>
        <span className="animate-float-bob shrink-0">
          <PixelIcon id="star" size={24} />
        </span>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Full Player Identity & Etheria 16-Bit Pixel Studio */}
        <section className="lg:col-span-7 pixel-panel p-4 sm:p-5 space-y-5 overflow-hidden">
          <div className="pixel-header-gradient -mx-4 sm:-mx-5 -mt-4 sm:-mt-5 px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2 border-b border-sky-400/25">
            <div className="flex items-center gap-2">
              <PixelIcon id="user" size={18} />
              <h2 className="text-sm sm:text-base font-bold text-white">
                {tr(language, I18N.playerIdentity.en, I18N.playerIdentity.th)}
              </h2>
            </div>
            <button
              type="button"
              onClick={handleRandomizeLook}
              className="pixel-btn pixel-btn-sapphire px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 shrink-0"
            >
              <PixelIcon id="reroll" size={14} />
              <span>
                {tr(language, I18N.randomizeAppearance.en, I18N.randomizeAppearance.th)}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Name */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-300">
                {tr(language, I18N.playerName.en, I18N.playerName.th)}
              </label>
              <input
                type="text"
                maxLength={28}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-slate-950 border-2 border-slate-600 px-3 py-2 text-sm text-white focus:border-amber-400 outline-none"
              />
            </div>

            {/* Gender / Division */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-300">
                {tr(language, I18N.gender.en, I18N.gender.th)}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['male', 'female'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      pixelAudio.playSfx('click');
                      setGender(g);
                    }}
                    className={`pixel-btn py-2 px-2 text-xs font-bold ${
                      gender === g
                        ? 'pixel-btn-sapphire'
                        : 'pixel-btn-slate'
                    }`}
                  >
                    {tr(language, I18N[g].en, I18N[g].th)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Starter Position Focus & Role Archetype Preview */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-300">
              {tr(language, I18N.starterPosition.en, I18N.starterPosition.th)}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {POSITIONS.map((pos) => (
                <button
                  key={pos.id}
                  type="button"
                  onClick={() => {
                    pixelAudio.playSfx('click');
                    setPreferredPosition(pos.id);
                  }}
                  className={`pixel-btn py-2 px-2 text-xs font-bold ${
                    preferredPosition === pos.id
                      ? 'pixel-btn-emerald'
                      : 'pixel-btn-slate'
                  }`}
                >
                  {tr(language, pos.en, pos.th)}
                </button>
              ))}
            </div>
            <div className="pixel-panel-dark px-3 py-2 flex items-start gap-2 text-xs">
              <PixelIcon id="tactics" size={16} className="mt-0.5 shrink-0" />
              <div>
                <p className="font-bold text-emerald-300">
                  {tr(language, archetype.archetypeEn, archetype.archetypeTh)}
                </p>
                <p className="text-[11px] text-slate-300">
                  {tr(language, archetype.dutyEn, archetype.dutyTh)}
                </p>
              </div>
            </div>
          </div>

          {/* Etheria 64x64 Portrait Bust + 11-Layer Studio Controls */}
          <div className="pixel-panel-dark p-4 flex flex-col md:flex-row gap-4 items-center md:items-start">
            <div className="flex flex-col items-center gap-2.5 shrink-0">
              <PixelPortrait
                appearance={appearance}
                kitPrimary={nation.primaryColor}
                kitSecondary={nation.secondaryColor}
                kitAccent={nation.accentColor}
                mood={previewMood}
                size={140}
              />
              <span className="text-[11px] font-bold text-amber-300">
                {tr(language, '64x64 Etheria Bust Preview', 'ตัวอย่างตัวละคร 64x64 Pixel')}
              </span>
              <div className="flex flex-wrap justify-center gap-1 max-w-[160px]">
                {PREVIEW_MOODS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      pixelAudio.playSfx('click');
                      setPreviewMood(m.id);
                    }}
                    className={`pixel-btn px-2 py-0.5 text-[10px] font-bold ${
                      previewMood === m.id
                        ? 'pixel-btn-gold'
                        : 'pixel-btn-slate'
                    }`}
                  >
                    {tr(language, m.en, m.th)}
                  </button>
                ))}
              </div>
            </div>

            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2">
              {studioControls.map((ctrl) => {
                const currentVal = (appearance[ctrl.key] ?? 0) % ctrl.max;
                return (
                  <div
                    key={ctrl.key}
                    className="pixel-panel-dark px-2.5 py-1.5 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      {ctrl.swatch && (
                        <span
                          className="w-3 h-3 border border-slate-200/70 shrink-0"
                          style={{ backgroundColor: ctrl.swatch }}
                        />
                      )}
                      <span className="text-xs text-slate-200 font-bold truncate">
                        {ctrl.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => cycleField(ctrl.key, ctrl.max, -1)}
                        className="pixel-btn pixel-btn-slate px-2 py-0.5 text-xs font-bold"
                        aria-label={`Previous ${ctrl.label}`}
                      >
                        &lt;
                      </button>
                      <span className="text-[11px] font-pixel text-amber-300 min-w-[38px] text-center tabular-nums">
                        {currentVal + 1}/{ctrl.max}
                      </span>
                      <button
                        type="button"
                        onClick={() => cycleField(ctrl.key, ctrl.max, 1)}
                        className="pixel-btn pixel-btn-slate px-2 py-0.5 text-xs font-bold"
                        aria-label={`Next ${ctrl.label}`}
                      >
                        &gt;
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* World Seed Input */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-300">
              {tr(language, I18N.worldSeed.en, I18N.worldSeed.th)}
            </label>
            <input
              type="text"
              maxLength={32}
              value={seed}
              onChange={(e) => setSeed(e.target.value.toUpperCase() || 'DESTINY-000001')}
              className="w-full bg-slate-950 border-2 border-slate-600 px-3 py-2 text-xs sm:text-sm font-pixel text-amber-300 focus:border-amber-400 outline-none"
            />
          </div>
        </section>

        {/* Right: Fate-Determined Origin (Strictly Non-Selectable + Unlimited Free Rerolls) */}
        <section className="lg:col-span-5 pixel-panel p-4 sm:p-5 space-y-4 overflow-hidden">
          <div className="pixel-header-gradient -mx-4 sm:-mx-5 -mt-4 sm:-mt-5 px-4 sm:px-5 py-3 flex items-center justify-between gap-2 border-b-2 border-amber-400/35">
            <div className="flex items-center gap-2">
              <PixelIcon id="globe" size={18} />
              <h2 className="text-sm sm:text-base font-bold text-amber-300">
                {tr(language, I18N.fateDeterminedTitle.en, I18N.fateDeterminedTitle.th)}
              </h2>
            </div>
            <PixelIcon id="lock" size={16} />
          </div>

          <p className="text-xs text-sky-100/90 leading-relaxed">
            {tr(language, I18N.fateNotice.en, I18N.fateNotice.th)}
          </p>

          <div className="space-y-2.5 text-xs sm:text-sm">
            <div className="pixel-panel-dark p-3 flex items-center justify-between gap-2">
              <span className="text-slate-300 font-bold">
                {tr(language, I18N.birthNation.en, I18N.birthNation.th)}
              </span>
              <span className="flex items-center gap-2 font-bold text-white">
                <PixelNationCrest nation={nation} size={22} />
                {tr(language, nation.nameEn, nation.nameTh)}
              </span>
            </div>

            <div className="pixel-panel-dark p-3 flex items-center justify-between gap-2">
              <span className="text-slate-300 font-bold">
                {tr(language, I18N.footballTier.en, I18N.footballTier.th)}
              </span>
              <span className="font-bold text-cyan-300">
                {tr(language, 'Tier {n}', 'ระดับ Tier {n}', { n: birth.regionTier })}
              </span>
            </div>

            <div className="pixel-panel-dark p-3 flex items-center justify-between gap-2">
              <span className="text-slate-300 font-bold">
                {tr(language, I18N.familyStanding.en, I18N.familyStanding.th)}
              </span>
              <span
                className={`font-bold ${
                  birth.familyWealth === 'destitute'
                    ? 'text-rose-400'
                    : birth.familyWealth === 'working'
                      ? 'text-amber-300'
                      : birth.familyWealth === 'middle'
                        ? 'text-sky-300'
                        : 'text-emerald-400'
                }`}
              >
                {wealthLabel}
              </span>
            </div>

            <div className="pixel-panel-dark p-3 flex items-center justify-between gap-2">
              <span className="text-slate-300 font-bold">
                {tr(language, I18N.heightBuild.en, I18N.heightBuild.th)}
              </span>
              <span className="font-bold text-white tabular-nums">
                <AnimatedNumber value={birth.heightCm} /> {tr(language, 'cm', 'ซม.')} · {buildLabel}
              </span>
            </div>

            <div className="pixel-panel-dark p-3 flex items-center justify-between gap-2">
              <span className="text-slate-300 font-bold">
                {tr(language, I18N.dominantFoot.en, I18N.dominantFoot.th)}
              </span>
              <span className="font-bold text-emerald-300">{footLabel}</span>
            </div>

            <div className="pixel-panel-dark p-3 flex items-center justify-between gap-2">
              <span className="text-slate-300 font-bold">
                {tr(language, I18N.hiddenPotentialHint.en, I18N.hiddenPotentialHint.th)}
              </span>
              <span className="font-bold text-amber-300">
                {tr(language, 'Concealed by Fate (Scouted Later)', 'ซ่อนเร้นตามโชคชะตา (รอแมวมองประเมิน)')}
              </span>
            </div>

            <div className="pixel-panel-dark p-3 flex items-center justify-between gap-2">
              <span className="text-slate-300 font-bold">
                {tr(language, 'Starting Pocket Funds', 'เงินทุนตั้งต้น')}
              </span>
              <span className="font-bold text-amber-300 tabular-nums">
                $<AnimatedNumber value={birth.startingFunding} formatter={(n) => n.toLocaleString()} />
              </span>
            </div>
          </div>

          {/* Unlimited Zero-Cost Reroll Destiny Button */}
          <button
            type="button"
            onClick={handleRerollDestiny}
            className="w-full pixel-btn pixel-btn-gold py-3 px-4 text-sm font-bold flex items-center justify-center gap-2 min-h-[46px]"
          >
            <PixelIcon id="reroll" size={18} />
            <span>{tr(language, I18N.rerollDestiny.en, I18N.rerollDestiny.th)}</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              pixelAudio.playSfx('celebrate');
              const rect = e.currentTarget.getBoundingClientRect();
              emitConfetti(rect.left + rect.width / 2, rect.top);
              onStartCareer({
                name,
                gender,
                preferredPosition,
                appearance,
                birth,
              });
            }}
            className="w-full pixel-btn pixel-btn-emerald py-3.5 px-4 text-base font-bold flex items-center justify-center gap-2 min-h-[50px]"
          >
            <PixelIcon id="play" size={18} />
            <span>{tr(language, I18N.beginCareer.en, I18N.beginCareer.th)}</span>
          </button>
        </section>
      </div>
    </div>
  );
}
