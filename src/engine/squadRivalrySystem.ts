import { enforceThaiBilateralSpacing } from '../data/i18n';
import { seededRandom } from './prng';
import type { AiTeammate, Club, PlayerRole, PlayerState, PositionGroup, SquadRivalryState } from './types';

function roleToGroup(role: PlayerRole): PositionGroup {
  if (role === 'ST' || role === 'LW' || role === 'RW') return 'FWD';
  if (role === 'CAM') return 'AM';
  if (role === 'CM') return 'CM';
  if (role === 'CDM') return 'DM';
  if (role === 'GK') return 'GK';
  return 'DEF';
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function syncSquadRivalry(
  player: PlayerState,
  teammates: AiTeammate[],
  club: Club | undefined,
  seed = `${player.name}_${player.contract.clubId}`,
): SquadRivalryState {
  const rng = seededRandom(seed);
  const myGroup = roleToGroup(player.primaryRole);

  // Pick closest position teammate (prioritize marked rival or matching role/group)
  const matchingGroup = teammates.filter((t) => roleToGroup(t.role) === myGroup);
  const candidates = matchingGroup.length > 0 ? matchingGroup : teammates;

  const existingRival =
    player.squadRivalry?.rivalTeammateId
      ? candidates.find((t) => t.id === player.squadRivalry?.rivalTeammateId)
      : undefined;

  const flaggedRival = candidates.find((t) => t.isRival);
  const target =
    existingRival ??
    flaggedRival ??
    [...candidates].sort((a, b) => Math.abs(b.ovr - player.ovr) - Math.abs(a.ovr - player.ovr))[0];

  if (!target) {
    const fallbackOvr = clamp(player.ovr - 1, 45, 92);
    return {
      rivalTeammateId: 'rival_academy_sub',
      rivalName: 'Lucas Silva',
      rivalRole: player.primaryRole,
      rivalOvr: fallbackOvr,
      rivalForm: 6.7,
      playerStartingStatus:
        player.contract.squadRole === 'captain'
          ? 'captain'
          : player.managerTrust >= 48
            ? 'starting_xi'
            : 'impact_sub',
      competitionGap: player.ovr - fallbackOvr,
      summaryEn: 'Holding your tactical slot firmly in training.',
      summaryTh: 'กำลังครองตำแหน่งหลักในการซ้อมของทีมอย่างมั่นคง',
    };
  }

  const recentAvg =
    player.recentMatchRatings && player.recentMatchRatings.length > 0
      ? player.recentMatchRatings.reduce((a, b) => a + b, 0) / player.recentMatchRatings.length
      : player.seasonAppearances > 0
        ? player.seasonRatingSum / player.seasonAppearances
        : 6.8;

  const clubLevelBoost = club ? (4 - Math.min(3, club.tier)) * 1.5 : 0;
  const rivalForm = Number(
    clamp(6.4 + (target.ovr - 62) * 0.02 + clubLevelBoost * 0.08 + (rng() - 0.5) * 0.9, 5.8, 8.3).toFixed(1),
  );

  const playerScore =
    player.ovr +
    (recentAvg - 6.6) * 4 +
    (player.managerTrust - 50) * 0.12 +
    (player.sharpness - 55) * 0.08;
  const rivalScore = target.ovr + (rivalForm - 6.6) * 4;
  const competitionGap = Math.round(playerScore - rivalScore);

  let playerStartingStatus: SquadRivalryState['playerStartingStatus'] = 'starting_xi';
  if (player.contract.squadRole === 'captain') {
    playerStartingStatus = 'captain';
  } else if (player.injury && player.injury.weeksRemaining > 1) {
    playerStartingStatus = 'reserves';
  } else if (competitionGap < -3 || player.managerTrust < 34) {
    playerStartingStatus = 'impact_sub';
  } else if (competitionGap < -10) {
    playerStartingStatus = 'reserves';
  }

  const clubNameEn = club?.name ?? 'Club';
  const clubNameTh = club?.nameTh ?? club?.name ?? 'สโมสร';

  const summaryEn =
    playerStartingStatus === 'captain'
      ? `Undisputed captain & first-choice ${player.primaryRole} ahead of ${target.name}.`
      : playerStartingStatus === 'starting_xi'
        ? `Leading ${target.name} (+${Math.max(1, competitionGap)} pts) for the ${clubNameEn} starting XI.`
        : `Locked in an intense duel with ${target.name} (${target.ovr} OVR) for the starting berth.`;

  const summaryTh = enforceThaiBilateralSpacing(
    playerStartingStatus === 'captain'
      ? `กัปตันทีมและตัวจริงอันดับหนึ่งตำแหน่ง ${player.primaryRole} เหนือ ${target.name}`
      : playerStartingStatus === 'starting_xi'
        ? `ครองมือหนึ่งตำแหน่ง ${player.primaryRole} ของ ${clubNameTh} เหนือ ${target.name} (+${Math.max(1, competitionGap)} คะแนน)`
        : `กำลังชิงตำแหน่งตัวจริง ${player.primaryRole} กับ ${target.name} (OVR ${target.ovr}) อย่างเข้มข้น`,
  );

  return {
    rivalTeammateId: target.id,
    rivalName: target.name,
    rivalRole: target.role,
    rivalOvr: target.ovr,
    rivalForm,
    playerStartingStatus,
    competitionGap,
    summaryEn,
    summaryTh,
  };
}
