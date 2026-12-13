import { useMemo, useState } from 'react';
import {
  ACCESSORIES_CATALOG,
  EXPRESSIONS_CATALOG,
  EYEBROW_STYLES,
  EYE_COLORS_CATALOG,
  EYE_SHAPES,
  FACE_SHAPES,
  FACIAL_HAIRS,
  HAIR_HIGHLIGHTS,
  HAIR_PALETTES_CATALOG,
  HAIR_STYLES,
  KIT_STYLES_CATALOG,
  MARKINGS_CATALOG,
  OFF_PITCH_OUTFITS_CATALOG,
  SKIN_PALETTES_CATALOG,
  WRIST_GEAR_CATALOG,
  getAppearanceItemLabel,
} from '../../data/appearanceCatalog';
import {
  getTalentText,
  resolveBirthTalents,
} from '../../data/birthTalentsCatalog';
import {
  SIGNATURE_CATEGORY_LABELS,
  SIGNATURE_RARITY_STYLES,
  getSignatureMoveById,
  rollStartingSignatureMove,
} from '../../data/signatureMovesCatalog';
import { I18N, enforceThaiBilateralSpacing, tr } from '../../data/i18n';
import {
  EYE_COLORS,
  HAIR_PALETTES,
  NATIONS,
  SKIN_PALETTES,
  TACTICAL_ROLE_ARCHETYPES,
} from '../../data/worldCatalog';
import { pixelAudio } from '../../engine/audio';
import { DIFFICULTY_PROFILES } from '../../engine/difficultyConfig';
import { generateRandomSeed } from '../../engine/prng';
import type {
  AppearanceConfig,
  BirthDestiny,
  BirthTalentRarity,
  DifficultyMode,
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
    difficultyMode: DifficultyMode;
    innateSignatureMoveId?: string;
  }) => void;
};

type StudioTab = 'face' | 'hair' | 'gear' | 'wardrobe';

const POSITIONS: { id: PositionGroup; en: string; th: string }[] = [
  { id: 'FWD', en: 'Forward (ST / LW / RW)', th: 'กองหน้า (ST / LW / RW)' },
  { id: 'AM', en: 'Attacking Mid (CAM)', th: 'กองกลางตัวรุก (CAM)' },
  { id: 'CM', en: 'Central Mid (CM)', th: 'กองกลาง (CM)' },
  { id: 'DM', en: 'Defensive Mid (CDM)', th: 'กองกลางตัวรับ (CDM)' },
  { id: 'DEF', en: 'Defender (CB / LB / RB)', th: 'กองหลัง (CB / LB / RB)' },
  { id: 'GK', en: 'Goalkeeper (GK)', th: 'ผู้รักษาประตู (GK)' },
];

const PREVIEW_MOODS: { id: PortraitExpression; en: string; th: string }[] = [
  { id: 'determined', en: 'Studio', th: 'ตามที่เลือก' },
  { id: 'cheerful', en: 'Smile', th: 'ยิ้มแย้ม' },
  { id: 'fierce', en: 'Fierce', th: 'ดุดัน' },
  { id: 'stoic', en: 'Stoic', th: 'สุขุม' },
];

const TALENT_RARITY_STYLES: Record<
  BirthTalentRarity,
  { border: string; badge: string; title: string; auraRing: string; auraGlow: string }
> = {
  common: {
    border: 'border-slate-500/75 bg-[#0a1222]',
    badge: 'bg-slate-700 text-slate-100',
    title: 'text-slate-100',
    auraRing: 'border-emerald-400/55',
    auraGlow: '0 0 18px rgba(16, 185, 129, 0.28)',
  },
  rare: {
    border: 'border-sky-400/80 bg-sky-950/35',
    badge: 'bg-sky-600 text-sky-50',
    title: 'text-sky-200',
    auraRing: 'border-sky-400',
    auraGlow: '0 0 22px rgba(56, 189, 248, 0.42)',
  },
  epic: {
    border: 'border-purple-400/85 bg-purple-950/40',
    badge: 'bg-purple-600 text-purple-50',
    title: 'text-purple-200',
    auraRing: 'border-purple-400',
    auraGlow: '0 0 24px rgba(192, 132, 252, 0.46)',
  },
  mythic: {
    border: 'border-amber-400 bg-amber-950/45 pixel-mythic-frame',
    badge: 'bg-amber-400 text-slate-950',
    title: 'text-amber-200',
    auraRing: 'border-amber-300',
    auraGlow: '0 0 28px rgba(251, 191, 36, 0.56)',
  },
};

function getHighestRarity(talents: { rarity: BirthTalentRarity }[]): BirthTalentRarity {
  const rank: Record<BirthTalentRarity, number> = {
    common: 0,
    rare: 1,
    epic: 2,
    mythic: 3,
  };
  let best: BirthTalentRarity = 'common';
  for (const t of talents) {
    if (rank[t.rarity] > rank[best]) {
      best = t.rarity;
    }
  }
  return best;
}

export function CreatePlayerPage({
  language,
  onBack,
  onStartCareer,
}: CreatePlayerPageProps) {
  const [name, setName] = useState('Kittipong Star');
  const [gender, setGender] = useState<Gender>('male');
  const [preferredPosition, setPreferredPosition] = useState<PositionGroup>('FWD');
  const [difficultyMode, setDifficultyMode] = useState<DifficultyMode>('normal');
  const [seed, setSeed] = useState(() => generateRandomSeed(1));
  const [rerollCount, setRerollCount] = useState(0);
  const [lookRolls, setLookRolls] = useState(1);
  const [previewMood, setPreviewMood] = useState<PortraitExpression>('determined');
  const [studioTab, setStudioTab] = useState<StudioTab>('face');
  const [previewOutfitMode, setPreviewOutfitMode] = useState<'match_kit' | 'off_pitch'>('match_kit');
  const [appearance, setAppearance] = useState<AppearanceConfig>({
    faceShape: 0,
    skinTone: 2,
    hairStyle: 1,
    hairColor: 0,
    hairHighlight: 0,
    highlightColor: 7,
    facialHair: 0,
    eyebrowStyle: 0,
    eyeShape: 0,
    eyeColor: 0,
    expression: 0,
    marking: 0,
    accessory: 0,
    wristGear: 0,
    kitStyle: 0,
    offPitchOutfit: 1,
  });

  // Strictly determined by World Seed — ZERO manual selection for birth nation/tier/wealth/frame/potential/talents
  const birth = useMemo(
    () => rollBirthDestiny(seed, preferredPosition),
    [seed, preferredPosition],
  );
  const rolledSignatureMove = useMemo(
    () =>
      getSignatureMoveById(birth.innateSignatureMoveId) ??
      rollStartingSignatureMove(seed, preferredPosition),
    [birth.innateSignatureMoveId, seed, preferredPosition],
  );
  const rolledTalents = useMemo(() => resolveBirthTalents(birth.talents), [birth.talents]);
  const topRarity = useMemo(() => getHighestRarity(rolledTalents), [rolledTalents]);
  const auraStyle = TALENT_RARITY_STYLES[topRarity];
  const nation = NATIONS.find((n) => n.id === birth.nationId) ?? NATIONS[0]!;
  const archetype = TACTICAL_ROLE_ARCHETYPES[GROUP_DEFAULT_ROLE[preferredPosition]];
  const { emitSparks, emitFloatingText, emitConfetti } = usePixelFx();

  const handleRerollDestiny = (e: React.MouseEvent<HTMLButtonElement>) => {
    const nextCount = rerollCount + 1;
    const nextSeed = generateRandomSeed(nextCount);
    const nextBirth = rollBirthDestiny(nextSeed, preferredPosition);
    const nextMove = getSignatureMoveById(nextBirth.innateSignatureMoveId);

    pixelAudio.playSfx(
      nextMove?.rarity === 'MYTHIC' ? 'celebrate' : nextMove?.rarity === 'EPIC' ? 'coin' : 'reroll',
    );
    const rect = e.currentTarget.getBoundingClientRect();
    emitSparks(
      rect.left + rect.width / 2,
      rect.top + rect.height / 2,
      'gold',
      nextMove?.rarity === 'MYTHIC' ? 12 : 7,
    );
    emitFloatingText(
      rect.left + rect.width / 2,
      rect.top,
      tr(language, 'Destiny Rerolled!', 'สุ่มชะตาใหม่แล้ว!'),
      'gold',
    );
    setRerollCount(nextCount);
    setSeed(nextSeed);
  };

  const handleRandomizeLook = (e: React.MouseEvent<HTMLButtonElement>) => {
    pixelAudio.playSfx('reroll');
    const rect = e.currentTarget.getBoundingClientRect();
    emitSparks(rect.left + rect.width / 2, rect.top + rect.height / 2, 'sky', 6);
    const nextRoll = lookRolls + 1;
    setLookRolls(nextRoll);
    const nextApp = rollRandomAppearance(`${seed}::LOOK-${nextRoll}`, gender);
    setAppearance(nextApp);
    if ((nextApp.offPitchOutfit ?? 0) > 0 && studioTab === 'wardrobe') {
      setPreviewOutfitMode('off_pitch');
    }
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
    if (field === 'offPitchOutfit') {
      setPreviewOutfitMode('off_pitch');
    } else if (field === 'kitStyle') {
      setPreviewOutfitMode('match_kit');
    }
    setAppearance((prev) => {
      const current = prev[field] ?? 0;
      return {
        ...prev,
        [field]: (current + delta + max) % max,
      };
    });
  };

  type ControlSpec = {
    key: keyof AppearanceConfig;
    max: number;
    label: string;
    valueLabel: string;
    swatch?: string;
  };

  const tabControls: Record<StudioTab, ControlSpec[]> = {
    face: [
      {
        key: 'faceShape',
        max: APPEARANCE_LIMITS.faceShape,
        label: tr(language, I18N.faceShape.en, I18N.faceShape.th),
        valueLabel: getAppearanceItemLabel(FACE_SHAPES, appearance.faceShape, language),
      },
      {
        key: 'skinTone',
        max: APPEARANCE_LIMITS.skinTone,
        label: tr(language, I18N.skinTone.en, I18N.skinTone.th),
        valueLabel: getAppearanceItemLabel(SKIN_PALETTES_CATALOG, appearance.skinTone, language),
        swatch: SKIN_PALETTES[(appearance.skinTone ?? 0) % SKIN_PALETTES.length]?.base,
      },
      {
        key: 'eyebrowStyle',
        max: APPEARANCE_LIMITS.eyebrowStyle,
        label: tr(language, I18N.eyebrowStyle.en, I18N.eyebrowStyle.th),
        valueLabel: getAppearanceItemLabel(EYEBROW_STYLES, appearance.eyebrowStyle, language),
      },
      {
        key: 'eyeShape',
        max: APPEARANCE_LIMITS.eyeShape,
        label: tr(language, I18N.eyeShape.en, I18N.eyeShape.th),
        valueLabel: getAppearanceItemLabel(EYE_SHAPES, appearance.eyeShape, language),
      },
      {
        key: 'eyeColor',
        max: APPEARANCE_LIMITS.eyeColor,
        label: tr(language, I18N.eyeColor.en, I18N.eyeColor.th),
        valueLabel: getAppearanceItemLabel(EYE_COLORS_CATALOG, appearance.eyeColor, language),
        swatch: EYE_COLORS[(appearance.eyeColor ?? 0) % EYE_COLORS.length],
      },
      {
        key: 'expression',
        max: APPEARANCE_LIMITS.expression,
        label: tr(language, 'Expression', 'สีหน้าประจำตัว'),
        valueLabel: getAppearanceItemLabel(EXPRESSIONS_CATALOG, appearance.expression, language),
      },
    ],
    hair: [
      {
        key: 'hairStyle',
        max: APPEARANCE_LIMITS.hairStyle,
        label: tr(language, I18N.hairStyle.en, I18N.hairStyle.th),
        valueLabel: getAppearanceItemLabel(HAIR_STYLES, appearance.hairStyle, language),
      },
      {
        key: 'hairColor',
        max: APPEARANCE_LIMITS.hairColor,
        label: tr(language, I18N.hairColor.en, I18N.hairColor.th),
        valueLabel: getAppearanceItemLabel(HAIR_PALETTES_CATALOG, appearance.hairColor, language),
        swatch: HAIR_PALETTES[(appearance.hairColor ?? 0) % HAIR_PALETTES.length]?.base,
      },
      {
        key: 'hairHighlight',
        max: APPEARANCE_LIMITS.hairHighlight,
        label: tr(language, 'Hair Highlights', 'สไตล์ไฮไลต์ผม'),
        valueLabel: getAppearanceItemLabel(HAIR_HIGHLIGHTS, appearance.hairHighlight, language),
      },
      {
        key: 'highlightColor',
        max: APPEARANCE_LIMITS.highlightColor,
        label: tr(language, 'Highlight Dye', 'สีไฮไลต์ผม'),
        valueLabel: getAppearanceItemLabel(HAIR_PALETTES_CATALOG, appearance.highlightColor, language),
        swatch: HAIR_PALETTES[(appearance.highlightColor ?? 0) % HAIR_PALETTES.length]?.high,
      },
      {
        key: 'facialHair',
        max: APPEARANCE_LIMITS.facialHair,
        label: tr(language, I18N.facialHair.en, I18N.facialHair.th),
        valueLabel: getAppearanceItemLabel(FACIAL_HAIRS, appearance.facialHair, language),
      },
    ],
    gear: [
      {
        key: 'marking',
        max: APPEARANCE_LIMITS.marking,
        label: tr(language, I18N.marking.en, I18N.marking.th),
        valueLabel: getAppearanceItemLabel(MARKINGS_CATALOG, appearance.marking, language),
      },
      {
        key: 'accessory',
        max: APPEARANCE_LIMITS.accessory,
        label: tr(language, I18N.accessory.en, I18N.accessory.th),
        valueLabel: getAppearanceItemLabel(ACCESSORIES_CATALOG, appearance.accessory, language),
      },
      {
        key: 'wristGear',
        max: APPEARANCE_LIMITS.wristGear,
        label: tr(language, 'Wrist & Tape', 'เทปและสายรัดข้อมือ'),
        valueLabel: getAppearanceItemLabel(WRIST_GEAR_CATALOG, appearance.wristGear, language),
      },
    ],
    wardrobe: [
      {
        key: 'kitStyle',
        max: APPEARANCE_LIMITS.kitStyle,
        label: tr(language, I18N.kitStyle.en, I18N.kitStyle.th),
        valueLabel: getAppearanceItemLabel(KIT_STYLES_CATALOG, appearance.kitStyle, language),
      },
      {
        key: 'offPitchOutfit',
        max: APPEARANCE_LIMITS.offPitchOutfit,
        label: tr(language, 'Off-Pitch Wardrobe', 'ชุดลำลองนอกสนาม'),
        valueLabel: getAppearanceItemLabel(OFF_PITCH_OUTFITS_CATALOG, appearance.offPitchOutfit, language),
      },
    ],
  };

  const studioTabs: { id: StudioTab; en: string; th: string }[] = [
    { id: 'face', en: 'Face & Hair', th: 'ใบหน้าและดวงตา' },
    { id: 'hair', en: 'Hair & Beard', th: 'ทรงผมและหนวด' },
    { id: 'gear', en: 'Markings & Gear', th: 'เครื่องประดับ' },
    { id: 'wardrobe', en: 'Off-Pitch Style', th: 'ชุดลำลองและเสื้อ' },
  ];

  const activeControls = tabControls[studioTab];

  return (
    <div className="min-h-screen py-5 px-3 sm:px-6 max-w-6xl mx-auto space-y-4">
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
        <div className="flex items-center gap-2 min-w-0">
          <PixelIcon id="user" size={20} className="shrink-0" />
          <h1 className="text-base sm:text-2xl font-bold text-amber-300 truncate pixel-title-extrude">
            {tr(language, I18N.createTitle.en, I18N.createTitle.th)}
          </h1>
        </div>
      </div>

      {/* Prominent Gold-Bordered Focal Motto Plaque */}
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
        {/* Left: Illuminated RPG Hero Creator Studio & Pedestal */}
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
                className="w-full bg-[#070c17] border-2 border-[#3b5c91] px-3 py-2 text-sm font-bold text-white focus:border-amber-400 outline-none shadow-[inset_0_2px_4px_rgba(0,0,0,0.65)]"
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
                      gender === g ? 'pixel-btn-sapphire' : 'pixel-btn-slate'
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
                    preferredPosition === pos.id ? 'pixel-btn-emerald' : 'pixel-btn-slate'
                  }`}
                >
                  {tr(language, pos.en, pos.th)}
                </button>
              ))}
            </div>
            <div className="pixel-well px-3 py-2 flex items-start gap-2 text-xs">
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

          {/* Categorized 16-Bit Character & Wardrobe Studio */}
          <div className="pixel-well p-4 space-y-4">
            {/* Category Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {studioTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    pixelAudio.playSfx('click');
                    setStudioTab(tab.id);
                  }}
                  className={`pixel-btn py-2 px-2 text-[11px] font-bold ${
                    studioTab === tab.id ? 'pixel-btn-gold animate-tab-glow' : 'pixel-btn-slate'
                  }`}
                >
                  {tr(language, tab.en, tab.th)}
                </button>
              ))}
            </div>

            <div className="flex flex-col md:flex-row gap-4 items-center md:items-start">
              {/* Illuminated Stadium Turf Pedestal + Destiny Rarity Aura Ring */}
              <div className="flex flex-col items-center gap-2.5 shrink-0 w-full md:w-auto">
                <div className="relative flex flex-col items-center justify-center p-4 pixel-panel-dark border-sky-400/35 w-full max-w-[204px] overflow-hidden">
                  {/* Stadium Floodlight Backdrop inside Pedestal */}
                  <svg
                    viewBox="0 0 120 120"
                    shapeRendering="crispEdges"
                    className="absolute inset-0 w-full h-full pointer-events-none opacity-45 pixelated"
                    aria-hidden="true"
                  >
                    <polygon points="10,0 74,104 42,104" fill="#38bdf8" opacity={0.14} />
                    <polygon points="110,0 78,104 46,104" fill="#fbbf24" opacity={0.14} />
                    {/* Turf Stage Pedestal */}
                    <rect x={8} y={96} width={104} height={24} fill="#062e20" />
                    <rect x={14} y={96} width={92} height={3} fill="#10b981" opacity={0.75} />
                    <rect x={22} y={102} width={76} height={2} fill="#34d399" opacity={0.35} />
                  </svg>

                  {/* Animated Rarity Aura Ring Framing Portrait */}
                  <div
                    className={`relative z-10 p-1.5 border-2 ${auraStyle.auraRing} bg-[#09101d]/80`}
                    style={{ boxShadow: auraStyle.auraGlow }}
                  >
                    <PixelPortrait
                      appearance={appearance}
                      kitPrimary={nation.primaryColor}
                      kitSecondary={nation.secondaryColor}
                      kitAccent={nation.accentColor}
                      mood={previewMood}
                      previewOutfitMode={previewOutfitMode}
                      size={152}
                    />
                  </div>

                  {/* Nation + Rarity Pedestal Label */}
                  <div className="relative z-10 mt-2 flex items-center gap-1.5 bg-[#060a14]/90 border border-slate-600 px-2 py-0.5 text-[10px] font-bold">
                    <PixelNationCrest nation={nation} size={14} />
                    <span className={auraStyle.title}>
                      {tr(language, topRarity.toUpperCase(), topRarity.toUpperCase())}
                    </span>
                  </div>
                </div>

                {/* Outfit Mode Switcher */}
                <div className="grid grid-cols-2 gap-1.5 w-full max-w-[204px]">
                  <button
                    type="button"
                    onClick={() => {
                      pixelAudio.playSfx('click');
                      setPreviewOutfitMode('match_kit');
                    }}
                    className={`pixel-btn px-2 py-1.5 text-[10px] font-bold ${
                      previewOutfitMode === 'match_kit' ? 'pixel-btn-sapphire' : 'pixel-btn-slate'
                    }`}
                  >
                    {tr(language, 'Match Kit', 'ชุดแข่ง')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      pixelAudio.playSfx('click');
                      setPreviewOutfitMode('off_pitch');
                    }}
                    className={`pixel-btn px-2 py-1.5 text-[10px] font-bold ${
                      previewOutfitMode === 'off_pitch' ? 'pixel-btn-emerald' : 'pixel-btn-slate'
                    }`}
                  >
                    {tr(language, 'Wardrobe', 'ชุดลำลอง')}
                  </button>
                </div>

                {/* Expression Mood Strip */}
                <div className="flex flex-wrap justify-center gap-1 max-w-[204px]">
                  {PREVIEW_MOODS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        pixelAudio.playSfx('click');
                        setPreviewMood(m.id);
                      }}
                      className={`pixel-btn px-2 py-1 text-[10px] font-bold ${
                        previewMood === m.id ? 'pixel-btn-gold' : 'pixel-btn-slate'
                      }`}
                    >
                      {tr(language, m.en, m.th)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Right Active Category Item Controls */}
              <div className="w-full space-y-2">
                {activeControls.map((ctrl) => {
                  const currentVal = (appearance[ctrl.key] ?? 0) % ctrl.max;
                  return (
                    <div
                      key={ctrl.key}
                      className="pixel-panel-dark px-3 py-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {ctrl.swatch && (
                          <span
                            className="w-5 h-5 border-2 border-slate-200/80 shadow-[0_2px_0_#050811] shrink-0"
                            style={{ backgroundColor: ctrl.swatch }}
                          />
                        )}
                        <div className="min-w-0">
                          <div className="text-[11px] text-slate-400 font-bold truncate">
                            {ctrl.label}
                          </div>
                          <div className="text-xs text-sky-200 font-bold truncate">
                            {ctrl.valueLabel}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => cycleField(ctrl.key, ctrl.max, -1)}
                          className="pixel-btn pixel-btn-slate px-2.5 py-1.5 text-xs font-bold min-h-[34px]"
                          aria-label={`Previous ${ctrl.label}`}
                        >
                          &lt;
                        </button>
                        <span className="text-[11px] font-pixel text-amber-300 bg-[#060a14] border border-slate-700 px-2 py-1 min-w-[52px] text-center tabular-nums">
                          {currentVal + 1}/{ctrl.max}
                        </span>
                        <button
                          type="button"
                          onClick={() => cycleField(ctrl.key, ctrl.max, 1)}
                          className="pixel-btn pixel-btn-slate px-2.5 py-1.5 text-xs font-bold min-h-[34px]"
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
              className="w-full bg-[#070c17] border-2 border-[#3b5c91] px-3 py-2 text-xs sm:text-sm font-pixel text-amber-300 focus:border-amber-400 outline-none shadow-[inset_0_2px_4px_rgba(0,0,0,0.65)]"
            />
          </div>
        </section>

        {/* Right: Fate-Determined Origin Chamber + Innate Birth Talents (Strictly Seed-Locked) */}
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

          <div className="space-y-2 text-xs sm:text-sm">
            <div className="pixel-well p-2.5 flex items-center justify-between gap-2">
              <span className="text-slate-300 font-bold">
                {tr(language, I18N.birthNation.en, I18N.birthNation.th)}
              </span>
              <span className="flex items-center gap-2 font-bold text-white">
                <PixelNationCrest nation={nation} size={22} />
                {tr(language, nation.nameEn, nation.nameTh)}
              </span>
            </div>

            <div className="pixel-well p-2.5 flex items-center justify-between gap-2">
              <span className="text-slate-300 font-bold">
                {tr(language, I18N.footballTier.en, I18N.footballTier.th)}
              </span>
              <span className="font-bold text-cyan-300">
                {tr(language, 'Tier {n}', 'ระดับ Tier {n}', { n: birth.regionTier })}
              </span>
            </div>

            <div className="pixel-well p-2.5 flex items-center justify-between gap-2">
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

            <div className="pixel-well p-2.5 flex items-center justify-between gap-2">
              <span className="text-slate-300 font-bold">
                {tr(language, I18N.heightBuild.en, I18N.heightBuild.th)}
              </span>
              <span className="font-bold text-white tabular-nums">
                <AnimatedNumber value={birth.heightCm} /> {tr(language, 'cm', 'ซม.')} · {buildLabel}
              </span>
            </div>

            <div className="pixel-well p-2.5 flex items-center justify-between gap-2">
              <span className="text-slate-300 font-bold">
                {tr(language, I18N.dominantFoot.en, I18N.dominantFoot.th)}
              </span>
              <span className="font-bold text-emerald-300">{footLabel}</span>
            </div>

            <div className="pixel-well p-2.5 flex items-center justify-between gap-2">
              <span className="text-slate-300 font-bold">
                {tr(language, 'Starting Pocket Funds', 'เงินทุนตั้งต้น')}
              </span>
              <span className="font-bold text-amber-300 tabular-nums">
                $<AnimatedNumber value={birth.startingFunding} formatter={(n) => n.toLocaleString()} />
              </span>
            </div>
          </div>

          {/* Innate Birth Talents ("1 in 8 Billion") */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <PixelIcon id="star" size={16} />
                <h3 className="text-xs sm:text-sm font-bold text-amber-300">
                  {enforceThaiBilateralSpacing(
                    tr(language, 'Innate Birth Talents', 'พรสวรรค์ติดตัวแต่กำเนิด'),
                  )}
                </h3>
              </div>
              <span className="text-[11px] font-bold text-slate-400">
                {enforceThaiBilateralSpacing(
                  tr(language, `${rolledTalents.length} Traits Rolled`, `สุ่มได้ ${rolledTalents.length} อย่าง`),
                )}
              </span>
            </div>

            <div className="space-y-2">
              {rolledTalents.map((talent) => {
                const txt = getTalentText(talent, language);
                const rStyle = TALENT_RARITY_STYLES[talent.rarity];
                return (
                  <div
                    key={talent.id}
                    className={`border-2 p-2.5 space-y-1 ${rStyle.border}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <PixelIcon id={talent.icon} size={16} />
                        <span className={`text-xs font-bold truncate ${rStyle.title}`}>
                          {txt.name}
                        </span>
                      </div>
                      <span className={`px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${rStyle.badge}`}>
                        {txt.rarityLabel}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-snug">{txt.desc}</p>
                    <p className="text-[11px] font-bold text-emerald-300">{txt.summary}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Seed-Locked Innate Signature Move Card (Rolled Together with Destiny) */}
          {(() => {
            const catMeta = SIGNATURE_CATEGORY_LABELS[rolledSignatureMove.category];
            const rarMeta = SIGNATURE_RARITY_STYLES[rolledSignatureMove.rarity];
            return (
              <div className="space-y-2 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <PixelIcon id={catMeta.icon} size={16} />
                    <h3 className="text-xs sm:text-sm font-bold text-amber-300">
                      {tr(language, I18N.innateSignatureTitle.en, I18N.innateSignatureTitle.th)}
                    </h3>
                  </div>
                  <span className="text-[11px] font-bold text-slate-400">
                    {enforceThaiBilateralSpacing(
                      tr(language, 'Locked 1 per Character', 'ล็อก 1 ท่าประจำตัว'),
                    )}
                  </span>
                </div>

                <div className={`p-3 space-y-2 ${rarMeta.panelClass} ${rarMeta.glowClass}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="pixel-well p-1.5 shrink-0">
                        <PixelIcon id={catMeta.icon} size={18} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-white leading-snug truncate">
                          {tr(language, rolledSignatureMove.nameEn, rolledSignatureMove.nameTh)}
                        </p>
                        <p className="text-[10px] font-bold text-sky-200">
                          {tr(language, catMeta.en, catMeta.th)} ·{' '}
                          {rolledSignatureMove.compatiblePositions.join('/')}
                        </p>
                      </div>
                    </div>
                    <span className={`px-1.5 py-0.5 text-[10px] font-bold border shrink-0 ${rarMeta.badgeClass}`}>
                      {tr(language, rarMeta.labelEn, rarMeta.labelTh)}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-200 leading-snug">
                    {tr(language, rolledSignatureMove.descriptionEn, rolledSignatureMove.descriptionTh)}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold pt-0.5 border-t border-white/10">
                    <span className="text-amber-200 tabular-nums">
                      {tr(language, I18N.staminaCostLabel.en, I18N.staminaCostLabel.th)}:{' '}
                      {rolledSignatureMove.staminaCost}
                    </span>
                    <span className="text-cyan-200 tabular-nums">
                      {tr(language, I18N.cooldownLabel.en, I18N.cooldownLabel.th)}:{' '}
                      {rolledSignatureMove.cooldownMinutes}&apos;
                    </span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Career Difficulty Mode Selector */}
          <div className="pixel-panel-dark p-3 space-y-2 border border-amber-400/40">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                <PixelIcon id="shield" size={15} />
                <span>
                  {tr(language, 'Career Difficulty Mode', 'ระดับความยากของอาชีพ')}
                </span>
              </span>
              <span className="text-[10px] font-bold text-sky-200">
                {tr(
                  language,
                  DIFFICULTY_PROFILES[difficultyMode].taglineEn,
                  DIFFICULTY_PROFILES[difficultyMode].taglineTh,
                )}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['normal', 'hardcore', 'legend'] as DifficultyMode[]).map((mode) => {
                const prof = DIFFICULTY_PROFILES[mode];
                const active = difficultyMode === mode;
                const activeBtn =
                  mode === 'legend'
                    ? 'pixel-btn-crimson'
                    : mode === 'hardcore'
                      ? 'pixel-btn-gold'
                      : 'pixel-btn-emerald';
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      pixelAudio.playSfx('click');
                      setDifficultyMode(mode);
                    }}
                    className={`pixel-btn py-2 px-2 text-xs font-bold ${
                      active ? activeBtn : 'pixel-btn-slate'
                    }`}
                  >
                    {tr(language, prof.nameEn, prof.nameTh)}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-300 leading-snug">
              {tr(
                language,
                DIFFICULTY_PROFILES[difficultyMode].descEn,
                DIFFICULTY_PROFILES[difficultyMode].descTh,
              )}
            </p>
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
                birth: {
                  ...birth,
                  innateSignatureMoveId: rolledSignatureMove.id,
                },
                difficultyMode,
                innateSignatureMoveId: rolledSignatureMove.id,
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
