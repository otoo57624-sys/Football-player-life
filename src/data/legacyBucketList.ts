import { enforceThaiBilateralSpacing } from '../data/i18n';
import type {
  LegacyBucketListItem,
  ManagerModeState,
  PlayerState,
  PlaystyleTraitId,
  WorldState,
} from '../engine/types';

const makeItem = (item: LegacyBucketListItem): LegacyBucketListItem => ({
  ...item,
  nameTh: enforceThaiBilateralSpacing(item.nameTh),
  descTh: enforceThaiBilateralSpacing(item.descTh),
});

export const LEGACY_BUCKET_LIST: LegacyBucketListItem[] = [
  makeItem({
    id: 'bkt_first_league_title',
    category: 'club',
    nameEn: 'First League Crown',
    nameTh: 'แชมป์ลีกสมัยแรก',
    descEn: 'Win any domestic league championship trophy.',
    descTh: 'คว้าแชมป์ลีกภายในประเทศอย่างน้อย 1 สมัย',
    icon: 'trophy',
    cashReward: 25000,
    fameReward: 6,
    statuePoints: 10,
  }),
  makeItem({
    id: 'bkt_domestic_double',
    category: 'club',
    nameEn: 'Domestic Double',
    nameTh: 'ดับเบิลแชมป์ในประเทศ',
    descEn: 'Win both a league title and a domestic cup during your career.',
    descTh: 'คว้าทั้งแชมป์ลีกและฟุตบอลถ้วยในประเทศตลอดอาชีพ',
    icon: 'medal',
    cashReward: 40000,
    fameReward: 7,
    statuePoints: 12,
  }),
  makeItem({
    id: 'bkt_three_countries',
    category: 'club',
    nameEn: 'Three-Nation Conqueror',
    nameTh: 'พิชิตลีก 3 ประเทศ',
    descEn: 'Play official league matches for clubs across 3 different nations.',
    descTh: 'ค้าแข้งกับสโมสรใน 3 ประเทศแตกต่างกันขึ้นไป',
    icon: 'globe',
    cashReward: 45000,
    fameReward: 8,
    statuePoints: 14,
  }),
  makeItem({
    id: 'bkt_european_crown',
    category: 'club',
    nameEn: 'Continental Club Monarch',
    nameTh: 'จ้าวสโมสรทวีป',
    descEn: 'Win a Continental Club Cup (such as the European or Asian Champions Cup).',
    descTh: 'คว้าแชมป์ฟุตบอลสโมสรระดับทวีปได้สำเร็จ',
    icon: 'crown',
    cashReward: 95000,
    fameReward: 12,
    rewardTrophyId: 'tr_eur_champ_cup',
    statuePoints: 20,
  }),
  makeItem({
    id: 'bkt_world_club_champion',
    category: 'club',
    nameEn: 'World Club Champion',
    nameTh: 'แชมป์สโมสรโลก',
    descEn: 'Lift the World Club Championship trophy.',
    descTh: 'คว้าแชมป์ฟุตบอลชิงแชมป์สโมสรโลก',
    icon: 'globe',
    cashReward: 110000,
    fameReward: 12,
    rewardTrophyId: 'tr_world_club_cup',
    statuePoints: 18,
  }),
  makeItem({
    id: 'bkt_loyalty_eight_years',
    category: 'club',
    nameEn: 'Club Pillar (8 Seasons)',
    nameTh: 'เสาหลักสโมสร 8 ฤดูกาล',
    descEn: 'Serve a single club loyally for at least 8 seasons.',
    descTh: 'อยู่รับใช้สโมสรเดียวต่อเนื่องครบ 8 ฤดูกาลขึ้นไป',
    icon: 'shield',
    cashReward: 60000,
    fameReward: 9,
    statuePoints: 15,
  }),
  makeItem({
    id: 'bkt_captain_five_seasons',
    category: 'club',
    nameEn: 'Captain of Destiny (5+ Seasons)',
    nameTh: 'กัปตันผู้ยิ่งใหญ่ 5 ฤดูกาล',
    descEn: 'Serve as club captain across 5 or more seasons.',
    descTh: 'สวมปลอกแขนกัปตันทีมครบ 5 ฤดูกาลขึ้นไป',
    icon: 'medal',
    cashReward: 55000,
    fameReward: 8,
    statuePoints: 14,
  }),
  makeItem({
    id: 'bkt_underdog_giantkiller',
    category: 'club',
    nameEn: 'Underdog Miracle',
    nameTh: 'เทพนิยายม้ามืด',
    descEn: 'Win any trophy while playing for a club with reputation under 72 or grassroots origins.',
    descTh: 'คว้าแชมป์ร่วมกับสโมสรนอกสายตาที่มีชื่อเสียงต่ำกว่า 72',
    icon: 'lightning',
    cashReward: 50000,
    fameReward: 9,
    statuePoints: 14,
  }),
  makeItem({
    id: 'bkt_goals_100',
    category: 'stats',
    nameEn: 'Century Marksman (100 Goals)',
    nameTh: 'เพชฌฆาต 100 ประตู',
    descEn: 'Score 100 career official goals.',
    descTh: 'ยิงประตูรวมในอาชีพครบ 100 ประตู',
    icon: 'ball',
    cashReward: 30000,
    fameReward: 5,
    statuePoints: 10,
  }),
  makeItem({
    id: 'bkt_goals_300',
    category: 'stats',
    nameEn: '300-Goal Immortal',
    nameTh: 'ดาวยิงอมตะ 300 ประตู',
    descEn: 'Score 300 career official goals.',
    descTh: 'ยิงประตูรวมในอาชีพครบ 300 ประตู',
    icon: 'boot',
    cashReward: 120000,
    fameReward: 12,
    rewardTraitId: 'poacher',
    statuePoints: 22,
  }),
  makeItem({
    id: 'bkt_goals_500',
    category: 'stats',
    nameEn: '500-Goal Deity',
    nameTh: 'เทพเจ้าลูกหนัง 500 ประตู',
    descEn: 'Score 500 career official goals across clubs and country.',
    descTh: 'ยิงประตูรวมตลอดอาชีพครบ 500 ประตู',
    icon: 'crown',
    cashReward: 250000,
    fameReward: 15,
    statuePoints: 28,
  }),
  makeItem({
    id: 'bkt_assists_150',
    category: 'stats',
    nameEn: '150+ Career Assists',
    nameTh: 'จอมป้อน 150 แอสซิสต์',
    descEn: 'Provide 150 official career assists.',
    descTh: 'ทำแอสซิสต์รวมตลอดอาชีพครบ 150 ครั้งขึ้นไป',
    icon: 'tactics',
    cashReward: 85000,
    fameReward: 10,
    rewardTraitId: 'orchestrator',
    statuePoints: 18,
  }),
  makeItem({
    id: 'bkt_apps_500',
    category: 'stats',
    nameEn: 'Iron Career 500 Caps',
    nameTh: 'ลงสนาม 500 นัดอาชีพ',
    descEn: 'Reach 500 official career appearances.',
    descTh: 'ลงสนามอย่างเป็นทางการรวมครบ 500 นัด',
    icon: 'kit',
    cashReward: 90000,
    fameReward: 9,
    statuePoints: 16,
  }),
  makeItem({
    id: 'bkt_scoring_streak_8',
    category: 'stats',
    nameEn: 'Unstoppable Streak (6+ Matches)',
    nameTh: 'ยิงต่อเนื่อง 6 นัดรวด',
    descEn: 'Score in 6 consecutive matches.',
    descTh: 'ยิงประตูติดต่อกันครบ 6 นัดรวดขึ้นไป',
    icon: 'lightning',
    cashReward: 35000,
    fameReward: 6,
    statuePoints: 10,
  }),
  makeItem({
    id: 'bkt_season_35_goals',
    category: 'stats',
    nameEn: '35-Goal Golden Season',
    nameTh: 'ฤดูกาลทอง 35 ประตู',
    descEn: 'Score 35 or more goals in a single season.',
    descTh: 'ยิงครบ 35 ประตูขึ้นไปในหนึ่งฤดูกาลเดียว',
    icon: 'star',
    cashReward: 70000,
    fameReward: 8,
    statuePoints: 15,
  }),
  makeItem({
    id: 'bkt_clean_sheets_120',
    category: 'stats',
    nameEn: 'Fortress Keeper / Defender (100 CS)',
    nameTh: 'ป้อมปราการ 100 คลีนชีต',
    descEn: 'Record 100 career clean sheets.',
    descTh: 'เก็บคลีนชีตรวมตลอดอาชีพครบ 100 นัด',
    icon: 'shield',
    cashReward: 85000,
    fameReward: 9,
    statuePoints: 16,
  }),
  makeItem({
    id: 'bkt_national_debut',
    category: 'international',
    nameEn: 'Senior National Call-Up',
    nameTh: 'ติดทีมชาติชุดใหญ่',
    descEn: 'Earn your first senior international appearance.',
    descTh: 'ลงรับใช้ทีมชาติชุดใหญ่เป็นครั้งแรก',
    icon: 'flag',
    cashReward: 15000,
    fameReward: 6,
    statuePoints: 8,
  }),
  makeItem({
    id: 'bkt_national_100_caps',
    category: 'international',
    nameEn: 'National Centurion (100 Caps)',
    nameTh: 'ตำนานทีมชาติ 100 นัด',
    descEn: 'Earn 100 caps for your national team.',
    descTh: 'ติดทีมชาติครบ 100 นัดในระดับชุดใหญ่',
    icon: 'flag',
    cashReward: 95000,
    fameReward: 12,
    statuePoints: 20,
  }),
  makeItem({
    id: 'bkt_national_top_scorer',
    category: 'international',
    nameEn: 'National All-Time Top Scorer',
    nameTh: 'ดาวซัลโวสูงสุดทีมชาติ',
    descEn: 'Score 50+ international goals or surpass national scoring folklore.',
    descTh: 'ยิงประตูให้ทีมชาติครบ 50 ประตูขึ้นไป',
    icon: 'trophy',
    cashReward: 110000,
    fameReward: 12,
    statuePoints: 18,
  }),
  makeItem({
    id: 'bkt_world_championship',
    category: 'international',
    nameEn: 'World Football Champion',
    nameTh: 'แชมป์ฟุตบอลโลก',
    descEn: 'Win the quadrennial World Football Championship.',
    descTh: 'คว้าแชมป์มหกรรมฟุตบอลโลก 4 ปีครั้ง',
    icon: 'trophy',
    cashReward: 300000,
    fameReward: 20,
    rewardTrophyId: 'tr_world_nations_cup',
    statuePoints: 32,
  }),
  makeItem({
    id: 'bkt_world_golden_ball',
    category: 'individual',
    nameEn: 'World Golden Ball Winner',
    nameTh: 'เจ้าของรางวัลลูกบอลทองคำ',
    descEn: 'Win the World Best Player award.',
    descTh: 'คว้ารางวัลนักเตะยอดเยี่ยมอันดับ 1 ของโลกประจำปี',
    icon: 'crown',
    cashReward: 150000,
    fameReward: 15,
    rewardTrophyId: 'aw_world_best',
    statuePoints: 25,
  }),
  makeItem({
    id: 'bkt_golden_boot_twice',
    category: 'individual',
    nameEn: 'Two-Time Golden Boot',
    nameTh: 'ดาวซัลโว 2 สมัย',
    descEn: 'Win the Golden Boot award at least twice.',
    descTh: 'คว้ารางวัลรองเท้าทองคำ Golden Boot อย่างน้อย 2 สมัย',
    icon: 'boot',
    cashReward: 75000,
    fameReward: 9,
    statuePoints: 15,
  }),
  makeItem({
    id: 'bkt_all_time_club_scorer',
    category: 'individual',
    nameEn: 'World All-Time Top Chart',
    nameTh: 'ติดทำเนียบดาวยิงตลอดกาลโลก',
    descEn: 'Break into the World All-Time Goals or Assists record book.',
    descTh: 'ทำสถิติขึ้นแท่นผู้นำตลอดกาลของโลกในทำเนียบประวัติศาสตร์',
    icon: 'plaque',
    cashReward: 125000,
    fameReward: 12,
    statuePoints: 20,
  }),
  makeItem({
    id: 'bkt_rival_supremacy',
    category: 'individual',
    nameEn: 'Outshine Lifelong Rival',
    nameTh: 'เหนือกว่าคู่แข่งตลอดกาล',
    descEn: 'Beat your top lifelong AI rival in career OVR & goal/trophy output after 120+ matches.',
    descTh: 'ทำผลงานเหนือกว่าคู่แข่งอัจฉริยะร่วมรุ่นหลังผ่าน 120 นัด',
    icon: 'target',
    cashReward: 55000,
    fameReward: 8,
    statuePoints: 12,
  }),
  makeItem({
    id: 'bkt_business_tycoon',
    category: 'wealth',
    nameEn: 'Off-Pitch Mogul',
    nameTh: 'เจ้าสัวธุรกิจลูกหนัง',
    descEn: 'Own 5+ lifestyle/business/rental assets and hold 2,000,000+ funds.',
    descTh: 'ถือครองสินทรัพย์ธุรกิจและอสังหาริมทรัพย์ 5 ชิ้นพร้อมเงินทุน 2,000,000 ขึ้นไป',
    icon: 'coin',
    cashReward: 80000,
    fameReward: 7,
    statuePoints: 10,
  }),
  makeItem({
    id: 'bkt_tier1_90_ovr',
    category: 'legend',
    nameEn: '90+ OVR Global Icon',
    nameTh: 'ซูเปอร์สตาร์ OVR 90+',
    descEn: 'Reach an overall rating of 90 or higher.',
    descTh: 'พัฒนาพลังรวม OVR ไปจนถึงระดับ 90 ขึ้นไป',
    icon: 'star',
    cashReward: 90000,
    fameReward: 12,
    statuePoints: 18,
  }),
  makeItem({
    id: 'bkt_legend_mode_glory',
    category: 'legend',
    nameEn: 'Legend Difficulty Titan',
    nameTh: 'ยอดคนโหมดตำนาน',
    descEn: 'Win a league or continental trophy while playing on Legend difficulty.',
    descTh: 'คว้าแชมป์ลีกหรือถ้วยทวีปภายใต้โหมดความยากระดับตำนาน',
    icon: 'crown',
    cashReward: 160000,
    fameReward: 15,
    statuePoints: 26,
  }),
  makeItem({
    id: 'bkt_post_career_dynasty',
    category: 'legend',
    nameEn: 'Club Owner Dynasty',
    nameTh: 'เจ้าสโมสรสร้างอาณาจักร',
    descEn: 'Post-retirement: Upgrade any club facility to Level 3+ or win a trophy as manager.',
    descTh: 'หลังแขวนสตั๊ด: อัปเกรดสิ่งอำนวยความสะดวกสโมสรถึงระดับ 3 หรือคว้าแชมป์ในฐานะกุนซือ',
    icon: 'statue',
    cashReward: 0,
    fameReward: 10,
    statuePoints: 20,
  }),
];

export const LEGACY_BUCKET_BY_ID: Record<string, LegacyBucketListItem> = Object.fromEntries(
  LEGACY_BUCKET_LIST.map((item) => [item.id, item]),
);

export function computeRetirementStatueTier(
  unlockedMap: Record<string, { season: number; week: number }> | undefined,
): 'bronze' | 'silver' | 'gold' | 'mythic' {
  const count = Object.keys(unlockedMap ?? {}).length;
  let pts = 0;
  for (const id of Object.keys(unlockedMap ?? {})) {
    pts += LEGACY_BUCKET_BY_ID[id]?.statuePoints ?? 10;
  }
  if (count >= 16 || pts >= 220) return 'mythic';
  if (count >= 10 || pts >= 140) return 'gold';
  if (count >= 5 || pts >= 65) return 'silver';
  return 'bronze';
}

export function evaluateLegacyBucketList(
  player: PlayerState,
  world: WorldState,
  managerMode?: ManagerModeState | null,
): {
  player: PlayerState;
  newlyCompleted: LegacyBucketListItem[];
} {
  const unlocked: Record<string, { season: number; week: number }> = {
    ...(player.legacyBucketList ?? {}),
  };
  const completedNow: LegacyBucketListItem[] = [];

  const leagueWins = player.trophiesWon.filter((t) => t.type === 'league').length;
  const domesticCupWins = player.trophiesWon.filter(
    (t) => t.type === 'domestic_cup' || t.type === 'league_cup',
  ).length;
  const continentalWins = player.trophiesWon.filter((t) => t.type === 'continental_cup').length;
  const worldClubWins = player.trophiesWon.filter((t) => t.type === 'global_club_cup').length;
  const worldCupWins = player.trophiesWon.filter((t) => t.type === 'world_cup').length;
  const goldenBootWins = player.awardsWon.filter((a) => a.awardId === 'golden_boot').length;
  const worldBestWins = player.awardsWon.filter((a) => a.awardId === 'world_best').length;
  const currentClub = world.clubs[player.contract.clubId];
  const countriesCount = (player.clubCountriesPlayed ?? (currentClub ? [currentClub.nationId] : [])).length;

  const primaryRival = (world.prodigyRivals ?? [])[0];
  const beatRival =
    Boolean(primaryRival) &&
    player.careerAppearances >= 120 &&
    player.ovr >= (primaryRival?.ovr ?? 99) &&
    player.careerGoals + player.trophiesWon.length * 15 >=
      (primaryRival?.careerGoals ?? 0) + (primaryRival?.trophiesCount ?? 0) * 15;

  const isAllTimeLeader =
    (world.allTimeLeaderboards?.goals?.[0]?.isPlayer ?? false) ||
    (world.allTimeLeaderboards?.assists?.[0]?.isPlayer ?? false) ||
    world.records.mostCareerGoals.isPlayer ||
    world.records.mostCareerAssists.isPlayer;

  const hasFacilityTier3 = Boolean(
    managerMode?.ownershipUpgrades &&
      (managerMode.ownershipUpgrades.stadiumLevel >= 3 ||
        managerMode.ownershipUpgrades.academyLevel >= 3 ||
        managerMode.ownershipUpgrades.trainingLevel >= 3 ||
        managerMode.ownershipUpgrades.scoutingLevel >= 3 ||
        managerMode.ownershipUpgrades.brandingLevel >= 3),
  );

  const checks: Record<string, boolean> = {
    bkt_first_league_title: leagueWins >= 1,
    bkt_domestic_double: leagueWins >= 1 && domesticCupWins >= 1,
    bkt_three_countries: countriesCount >= 3,
    bkt_european_crown: continentalWins >= 1,
    bkt_world_club_champion: worldClubWins >= 1,
    bkt_loyalty_eight_years: player.oneClubSeasons >= 8 || player.contract.loyaltySeasons >= 8,
    bkt_captain_five_seasons: (player.captainSeasons ?? 0) >= 5,
    bkt_underdog_giantkiller:
      player.trophiesWon.length >= 1 && ((currentClub?.reputation ?? 80) < 72 || player.clubsPlayedCount <= 1),
    bkt_goals_100: player.careerGoals >= 100,
    bkt_goals_300: player.careerGoals >= 300,
    bkt_goals_500: player.careerGoals >= 500,
    bkt_assists_150: player.careerAssists >= 150,
    bkt_apps_500: player.careerAppearances >= 500,
    bkt_scoring_streak_8: (player.bestScoringStreak ?? 0) >= 6,
    bkt_season_35_goals: (player.bestSeasonGoals ?? player.seasonGoals) >= 35,
    bkt_clean_sheets_120: player.careerCleanSheets >= 100,
    bkt_national_debut: player.nationalCaps >= 1,
    bkt_national_100_caps: player.nationalCaps >= 100,
    bkt_national_top_scorer: player.nationalGoals >= 50,
    bkt_world_championship: worldCupWins >= 1 || (player.worldCupsWon ?? 0) >= 1,
    bkt_world_golden_ball: worldBestWins >= 1,
    bkt_golden_boot_twice: goldenBootWins >= 2,
    bkt_all_time_club_scorer: isAllTimeLeader,
    bkt_rival_supremacy: beatRival,
    bkt_business_tycoon: player.ownedAssetIds.length >= 5 && player.money >= 2000000,
    bkt_tier1_90_ovr: player.ovr >= 90,
    bkt_legend_mode_glory:
      player.difficultyMode === 'legend' && (leagueWins >= 1 || continentalWins >= 1),
    bkt_post_career_dynasty:
      Boolean(managerMode?.active) && ((managerMode?.trophiesWon ?? 0) >= 1 || hasFacilityTier3),
  };

  let cashBonus = 0;
  let fameBonus = 0;
  const extraTraits: PlaystyleTraitId[] = [];
  const extraTrophies: PlayerState['trophiesWon'] = [];

  for (const item of LEGACY_BUCKET_LIST) {
    if (!unlocked[item.id] && checks[item.id]) {
      unlocked[item.id] = { season: world.season, week: world.week };
      completedNow.push(item);
      cashBonus += item.cashReward;
      fameBonus += item.fameReward;
      if (item.rewardTraitId) {
        extraTraits.push(item.rewardTraitId);
      }
      if (
        item.rewardTrophyId &&
        !player.trophiesWon.some((t) => t.trophyId === item.rewardTrophyId)
      ) {
        // Record commemorative plaque if unlocked via milestone without duplicating main cup
        extraTrophies.push({
          season: world.season,
          nameEn: `${item.nameEn} Plaque`,
          nameTh: enforceThaiBilateralSpacing(`โล่เกียรติคุณ ${item.nameTh}`),
          type: 'continental_cup',
          trophyId: item.rewardTrophyId,
        });
      }
    }
  }

  if (completedNow.length === 0 && player.retirementStatueTier) {
    return { player, newlyCompleted: [] };
  }

  const nextUnlockedTraits = Array.from(new Set([...player.unlockedTraits, ...extraTraits]));
  const nextStatueTier = computeRetirementStatueTier(unlocked);

  return {
    player: {
      ...player,
      money: player.money + cashBonus,
      careerEarnings: player.careerEarnings + cashBonus,
      fame: Math.min(100, player.fame + fameBonus),
      unlockedTraits: nextUnlockedTraits,
      legacyBucketList: unlocked,
      retirementStatueTier: nextStatueTier,
      trophiesWon: extraTrophies.length > 0 ? [...player.trophiesWon, ...extraTrophies] : player.trophiesWon,
    },
    newlyCompleted: completedNow,
  };
}
