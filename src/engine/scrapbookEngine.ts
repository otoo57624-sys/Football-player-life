import { enforceThaiBilateralSpacing } from '../data/i18n';
import type {
  Club,
  PlayerState,
  ScrapbookEntry,
  ScrapbookMomentKind,
  WorldState,
} from './types';

export function buildScrapbookDateLabel(season: number, week: number, lang: 'en' | 'th'): string {
  if (lang === 'th') {
    return enforceThaiBilateralSpacing(`ฤดูกาลที่ ${season} · สัปดาห์ที่ ${week}`);
  }
  return `Season ${season} · Week ${week}`;
}

export function getScrapbookKindLabel(kind: ScrapbookMomentKind, lang: 'en' | 'th'): string {
  const map: Record<ScrapbookMomentKind, { en: string; th: string }> = {
    pro_debut: { en: 'PRO DEBUT', 'th': 'ประเดิมสนามอาชีพ' },
    first_goal_or_clean_sheet: { en: 'FIRST BREAKTHROUGH', th: 'ประตูแรก / คลีนชีตแรก' },
    first_major_trophy: { en: 'CHAMPION GLORY', th: 'แชมป์แรกสุดยิ่งใหญ่' },
    squad_celebration: { en: 'SQUAD CELEBRATION', th: 'ฉลองร่วมกับเพื่อนร่วมทีม' },
    golden_award: { en: 'GOLDEN HONOR', th: 'รางวัลเกียรติยศทองคำ' },
    injury_comeback: { en: 'THE COMEBACK', th: 'คัมแบ็กสู่สังเวียน' },
    farewell_retirement: { en: 'FINAL CURTAIN', th: 'บทสรุปแห่งตำนาน' },
  };
  return lang === 'th' ? enforceThaiBilateralSpacing(map[kind].th) : map[kind].en;
}

export function captureScrapbookMilestone(params: {
  player: PlayerState;
  world: WorldState;
  kind: ScrapbookMomentKind;
  milestoneKey: string;
  club?: Club;
  opponentClub?: Club;
  matchScore?: string;
  featuredTeammateName?: string;
  captionEn: string;
  captionTh: string;
  trophyId?: string;
  awardId?: string;
}): PlayerState {
  const {
    player,
    world,
    kind,
    milestoneKey,
    club: passedClub,
    opponentClub,
    matchScore,
    featuredTeammateName,
    captionEn,
    captionTh,
    trophyId,
    awardId,
  } = params;

  const existing = player.scrapbook ?? [];
  if (existing.some((e) => e.milestoneKey === milestoneKey)) {
    return player;
  }

  const club = passedClub ?? world.clubs[player.contract.clubId];
  const clubName = club?.name ?? player.contract.clubId;
  const clubNameTh = club?.nameTh ?? clubName;

  const pickedTeammate =
    featuredTeammateName
      ? world.teammates.find((t) => t.name === featuredTeammateName)
      : world.teammates.find((t) => t.roleTag === 'best_friend') ?? world.teammates[0];

  const entry: ScrapbookEntry = {
    id: `pol_${milestoneKey}_s${world.season}_w${world.week}`,
    milestoneKey,
    kind,
    season: world.season,
    week: world.week,
    age: player.age,
    dateLabelEn: buildScrapbookDateLabel(world.season, world.week, 'en'),
    dateLabelTh: buildScrapbookDateLabel(world.season, world.week, 'th'),
    clubId: club?.id ?? player.contract.clubId,
    clubName,
    clubNameTh,
    primaryColor: club?.primaryColor ?? '#1d4ed8',
    secondaryColor: club?.secondaryColor ?? '#f8fafc',
    accentColor: club?.accentColor ?? '#fbbf24',
    kitPattern: club?.kitPattern,
    crest: club?.crest,
    opponentName: opponentClub?.name,
    opponentNameTh: opponentClub?.nameTh ?? opponentClub?.name,
    matchScore,
    captionEn,
    captionTh: enforceThaiBilateralSpacing(captionTh),
    featuredTeammateName: featuredTeammateName ?? pickedTeammate?.name,
    featuredTeammateAppearance: pickedTeammate?.appearance,
    playerAppearance: { ...player.appearance },
    trophyId,
    awardId,
  };

  return {
    ...player,
    scrapbook: [...existing, entry],
  };
}
