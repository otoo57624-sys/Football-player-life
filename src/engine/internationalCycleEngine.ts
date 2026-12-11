import { enforceThaiBilateralSpacing } from '../data/i18n';
import { createRng } from './prng';
import type { InternationalCycleState, Nation, PlayerState, WorldState } from './types';

function getCycleYear(season: number): 1 | 2 | 3 | 4 {
  const mod = ((season - 1) % 4) + 1;
  return mod as 1 | 2 | 3 | 4;
}

export function evaluateNationalCallUp(
  player: PlayerState,
  world: WorldState,
): {
  status: InternationalCycleState['callUpStatus'];
  reasonEn: string;
  reasonTh: string;
} {
  const nation = world.nations.find((n) => n.id === player.birth.nationId);
  const nationTier = nation?.regionTier ?? 3;
  const ovrThreshold =
    nationTier === 1 ? 75 : nationTier === 2 ? 70 : nationTier === 3 ? 64 : 58;
  const starterThreshold = ovrThreshold + 6;
  const avgRating =
    player.seasonAppearances > 0
      ? player.seasonRatingSum / player.seasonAppearances
      : 6.6;
  const inFormBoost = avgRating >= 7.1 ? 3 : avgRating < 6.4 ? -3 : 0;
  const effectiveScore = player.ovr + Math.round(player.fame * 0.08) + inFormBoost;

  if (player.injury && player.injury.weeksRemaining > 0) {
    return {
      status: 'watchlisted',
      reasonEn: 'Medical staff monitoring recovery before finalizing national squad.',
      reasonTh: enforceThaiBilateralSpacing('ทีมแพทย์ทีมชาติกำลังติดตามอาการบาดเจ็บก่อนตัดสินใจเรียกตัว'),
    };
  }

  if (player.nationalCaptain || (effectiveScore >= starterThreshold + 4 && player.nationalCaps >= 20)) {
    return {
      status: 'captain',
      reasonEn: 'Undisputed national leader & automatic first-team selection.',
      reasonTh: enforceThaiBilateralSpacing('แกนหลักและผู้นำทัพทีมชาติชุดใหญ่แบบไร้ข้อกังขา'),
    };
  }

  if (effectiveScore >= starterThreshold) {
    return {
      status: 'key_starter',
      reasonEn: `Starting XI regular (${player.ovr} OVR vs ${starterThreshold} bar).`,
      reasonTh: enforceThaiBilateralSpacing(
        `ตัวจริงทีมชาติชุดใหญ่ (พลังรวม OVR ${player.ovr} ผ่านเกณฑ์ ${starterThreshold})`,
      ),
    };
  }

  if (effectiveScore >= ovrThreshold) {
    return {
      status: 'squad_member',
      reasonEn: `Senior squad rotation call-up (${player.ovr} OVR vs ${ovrThreshold} bar).`,
      reasonTh: enforceThaiBilateralSpacing(
        `มีชื่อติดโผทีมชาติชุดใหญ่ (พลังรวม OVR ${player.ovr} ผ่านเกณฑ์ ${ovrThreshold})`,
      ),
    };
  }

  if (effectiveScore >= ovrThreshold - 5) {
    return {
      status: 'watchlisted',
      reasonEn: `On national scouting radar — reach ${ovrThreshold}+ OVR and strong club form.`,
      reasonTh: enforceThaiBilateralSpacing(
        `อยู่ในสายตาแมวมองทีมชาติ — พัฒนา OVR ถึง ${ovrThreshold} เพื่อติดธง`,
      ),
    };
  }

  return {
    status: 'not_called',
    reasonEn: `Needs ${ovrThreshold}+ OVR and top-division minutes to challenge for a call-up.`,
    reasonTh: enforceThaiBilateralSpacing(
      `ต้องยกระดับ OVR สู่ ${ovrThreshold} และโชว์ฟอร์มสโมสรให้โดดเด่น`,
    ),
  };
}

export function buildInternationalCycleState(
  season: number,
  world: Pick<WorldState, 'seed' | 'nations'>,
  player?: PlayerState,
  prevHistory?: InternationalCycleState['worldCupWinnersHistory'],
): InternationalCycleState {
  const yearInCycle = getCycleYear(season);
  const cycleIndex = Math.floor((season - 1) / 4) + 1;
  const nextWorldCupSeason = cycleIndex * 4;
  const rng = createRng(`INTL_CYCLE::${world.seed}::${cycleIndex}`);
  const hostNations = world.nations.filter((n) => n.regionTier <= 2);
  const hostNation = rng.pick(hostNations.length > 0 ? hostNations : world.nations);

  const stageMap: Record<
    1 | 2 | 3 | 4,
    { stage: InternationalCycleState['stage']; en: string; th: string }
  > = {
    1: {
      stage: 'qualifiers',
      en: 'Year 1/4: World Championship Qualifiers Open',
      th: 'ปีที่ 1/4: รอบคัดเลือกฟุตบอลโลกเปิดฉาก',
    },
    2: {
      stage: 'continental_window',
      en: 'Year 2/4: Continental Nations Championship',
      th: 'ปีที่ 2/4: ศึกชิงแชมป์แห่งชาติทวีป',
    },
    3: {
      stage: 'pre_world_camp',
      en: 'Year 3/4: Final Qualifiers & Pre-World Friendlies',
      th: 'ปีที่ 3/4: คัดเลือกโค้งสุดท้ายและอุ่นเครื่องทีมชาติ',
    },
    4: {
      stage: 'world_championship_year',
      en: `Year 4/4: WORLD FOOTBALL CHAMPIONSHIP (Season ${season})`,
      th: `ปีที่ 4/4: มหกรรมฟุตบอลโลกชิงแชมป์โลก (ฤดูกาล ${season})`,
    },
  };

  const callUp = player
    ? evaluateNationalCallUp(player, { ...world, season } as WorldState)
    : {
        status: 'not_called' as const,
        reasonEn: 'Awaiting international scouting assessment.',
        reasonTh: enforceThaiBilateralSpacing('รอการประเมินฟอร์มจากทีมงานทีมชาติ'),
      };

  return {
    cycleIndex,
    yearInCycle,
    stage: stageMap[yearInCycle].stage,
    stageLabelEn: stageMap[yearInCycle].en,
    stageLabelTh: enforceThaiBilateralSpacing(stageMap[yearInCycle].th),
    callUpStatus: callUp.status,
    callUpReasonEn: callUp.reasonEn,
    callUpReasonTh: callUp.reasonTh,
    worldCupWinnersHistory: prevHistory ?? [],
    nextWorldCupSeason,
    hostNationId: hostNation?.id ?? 'eng',
  };
}

export function resolveSeasonWorldCupAndContinentalCycle(
  player: PlayerState,
  world: WorldState,
): {
  player: PlayerState;
  internationalCycle: InternationalCycleState;
  headlineEn?: string;
  headlineTh?: string;
} {
  const yearInCycle = getCycleYear(world.season);
  const existingHistory = world.internationalCycle?.worldCupWinnersHistory ?? [];
  const nextHistory = [...existingHistory];
  let nextPlayer = { ...player };
  let headlineEn: string | undefined;
  let headlineTh: string | undefined;

  const rng = createRng(`WC_CYCLE_RES::${world.seed}::${world.season}`);
  const tier1And2: Nation[] = world.nations.filter((n) => n.regionTier <= 2);
  const userNation = world.nations.find((n) => n.id === player.birth.nationId);

  if (yearInCycle === 4) {
    // Quadrennial World Championship Finals!
    const callUp = evaluateNationalCallUp(player, world);
    const playerInSquad =
      callUp.status === 'squad_member' ||
      callUp.status === 'key_starter' ||
      callUp.status === 'captain';

    const winnerPool = tier1And2.length >= 2 ? tier1And2 : world.nations;
    const weightedWinner = rng.weightedPick(
      winnerPool.map((n) => ({
        item: n,
        weight:
          n.footballCulture +
          (n.id === player.birth.nationId && playerInSquad ? Math.round(player.ovr * 0.45) : 0),
      })),
    );
    const runnerUpPool = winnerPool.filter((n) => n.id !== weightedWinner.id);
    const runnerUp = rng.pick(runnerUpPool.length > 0 ? runnerUpPool : winnerPool);

    let goldenBallName = weightedWinner.nameEn + ' Maestro';
    const rivalWinner = (world.prodigyRivals ?? []).find((r) => r.nationId === weightedWinner.id);
    if (weightedWinner.id === player.birth.nationId && playerInSquad) {
      goldenBallName = player.name;
    } else if (rivalWinner) {
      goldenBallName = rivalWinner.name;
    } else if ((world.worldCohortStars ?? []).length > 0) {
      const topStar = world.worldCohortStars!.find((s) => s.nationId === weightedWinner.id);
      if (topStar) goldenBallName = topStar.name;
    }

    nextHistory.push({
      season: world.season,
      winnerNationId: weightedWinner.id,
      runnerUpNationId: runnerUp.id,
      goldenBallName,
    });

    if (playerInSquad) {
      const bonusCaps = weightedWinner.id === player.birth.nationId ? 7 : rng.int(3, 6);
      const bonusGoals =
        player.primaryRole === 'GK' || player.primaryRole === 'CB'
          ? rng.int(0, 1)
          : rng.int(1, 5);
      nextPlayer = {
        ...nextPlayer,
        nationalTeamCapped: true,
        nationalCaps: nextPlayer.nationalCaps + bonusCaps,
        nationalGoals: nextPlayer.nationalGoals + bonusGoals,
        nationalAssists: (nextPlayer.nationalAssists ?? 0) + rng.int(0, 3),
        worldCupsPlayed: (nextPlayer.worldCupsPlayed ?? 0) + 1,
        fame: Math.min(100, nextPlayer.fame + 6),
      };
      if (weightedWinner.id === player.birth.nationId) {
        nextPlayer.worldCupsWon = (nextPlayer.worldCupsWon ?? 0) + 1;
        nextPlayer.fame = Math.min(100, nextPlayer.fame + 14);
        const alreadyWonWcTrophy = nextPlayer.trophiesWon.some(
          (t) => t.season === world.season && t.type === 'world_cup',
        );
        if (!alreadyWonWcTrophy) {
          nextPlayer.trophiesWon = [
            ...nextPlayer.trophiesWon,
            {
              season: world.season,
              nameEn: `World Football Championship (Season ${world.season})`,
              nameTh: enforceThaiBilateralSpacing(`แชมป์ฟุตบอลโลก (ฤดูกาล ${world.season})`),
              type: 'world_cup',
              trophyId: 'tr_world_nations_cup',
            },
          ];
        }
      }
    }

    headlineEn = `WORLD CHAMPIONSHIP FINAL: ${weightedWinner.nameEn} defeated ${runnerUp.nameEn} to lift the Season ${world.season} World Crown!`;
    headlineTh = enforceThaiBilateralSpacing(
      `นัดชิงฟุตบอลโลก: ${weightedWinner.nameTh} เอาชนะ ${runnerUp.nameTh} คว้าแชมป์โลกฤดูกาล ${world.season} อย่างยิ่งใหญ่`,
    );
  } else if (yearInCycle === 2) {
    // Continental Nations window
    const callUp = evaluateNationalCallUp(player, world);
    const playerInSquad =
      callUp.status === 'squad_member' ||
      callUp.status === 'key_starter' ||
      callUp.status === 'captain';
    if (playerInSquad && userNation) {
      const wonCont = rng.chance(Math.min(35, Math.round(userNation.footballCulture * 0.25 + player.ovr * 0.12)));
      nextPlayer = {
        ...nextPlayer,
        nationalTeamCapped: true,
        nationalCaps: nextPlayer.nationalCaps + rng.int(3, 5),
        nationalGoals:
          nextPlayer.nationalGoals + (player.primaryRole === 'GK' ? 0 : rng.int(0, 3)),
      };
      if (wonCont) {
        nextPlayer.continentalCupsWon = (nextPlayer.continentalCupsWon ?? 0) + 1;
        nextPlayer.trophiesWon = [
          ...nextPlayer.trophiesWon,
          {
            season: world.season,
            nameEn: `Continental Nations Championship (Season ${world.season})`,
            nameTh: enforceThaiBilateralSpacing(`แชมป์แห่งชาติทวีป (ฤดูกาล ${world.season})`),
            type: 'continental_nations_cup',
            trophyId: 'tr_continental_nations_cups',
          },
        ];
        headlineEn = `${userNation.nameEn} captured the Continental Nations Championship with ${player.name} starring!`;
        headlineTh = enforceThaiBilateralSpacing(
          `${userNation.nameTh} คว้าแชมป์แห่งชาติทวีป โดยมี ${player.name} ร่วมสร้างตำนาน`,
        );
      }
    }
  }

  const nextCycle = buildInternationalCycleState(
    world.season + 1,
    world,
    nextPlayer,
    nextHistory.slice(-25),
  );

  return {
    player: nextPlayer,
    internationalCycle: nextCycle,
    headlineEn,
    headlineTh,
  };
}
