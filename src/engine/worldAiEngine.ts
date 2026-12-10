import { enforceThaiBilateralSpacing } from '../data/i18n';
import { createRng } from './prng';
import type { Club, TacticalStyle, WorldAiTransferMove, WorldState } from './types';

const AI_PLAYER_FIRST = [
  'Mateo',
  'Jude',
  'Kaito',
  'Thiago',
  'Lukas',
  'Tariq',
  'Victor',
  'Enzo',
  'Suphanat',
  'Rafael',
  'Noah',
  'Elias',
];

const AI_PLAYER_LAST = [
  'Vargas',
  'Belling',
  'Sato',
  'Pereira',
  'Weber',
  'Haddad',
  'Morel',
  'Costa',
  'Krabuan',
  'Lindholm',
  'Bianchi',
  'Mensah',
];

const AI_MANAGER_NAMES = [
  'Carlo Ferri',
  'Julian Brandt',
  'Diego Almada',
  'Kenji Morita',
  'Alistair Ward',
  'Henrik Solberg',
  'Somsak Boonmee',
  'Nuno Teixeira',
];

const AI_TACTICS: TacticalStyle[] = [
  'gegenpress',
  'counter',
  'tiki_taka',
  'low_block',
  'wing_play',
];

export function runWeeklyGlobalClubAi(
  world: WorldState,
  seed: string,
  playerClubId: string,
): WorldState {
  const weekStamp = world.season * 100 + world.week;
  if (world.aiReport?.lastProcessedWeek === weekStamp) {
    return world;
  }

  const rng = createRng(`WORLDAI::${seed}::${world.season}::${world.week}`);
  const clubs = { ...world.clubs };
  const recentMoves: WorldAiTransferMove[] = [...(world.aiReport?.recentMoves ?? [])];
  const newsAdditions: WorldState['newsFeed'] = [];

  const proClubs = Object.values(clubs).filter((c) => c.tier >= 1);
  if (proClubs.length < 4) {
    return {
      ...world,
      aiReport: { recentMoves: recentMoves.slice(0, 12), lastProcessedWeek: weekStamp },
    };
  }

  // 1. Smart AI Squad Line Scouting & AI-to-AI Transfers during windows or mid-season peaks
  const isTransferActive =
    world.week <= 4 ||
    (world.week >= 12 && world.week <= 15) ||
    (world.week >= 25 && world.week <= 28) ||
    world.week >= 36;

  if (isTransferActive || rng.chance(0.45)) {
    const buyer = rng.pick(
      proClubs.filter((c) => c.tier <= 2 && c.budget >= 200000),
    ) ?? rng.pick(proClubs);
    const sellerCandidates = proClubs.filter(
      (c) => c.id !== buyer.id && c.reputation <= buyer.reputation + 6,
    );
    const seller = sellerCandidates.length > 0 ? rng.pick(sellerCandidates) : rng.pick(proClubs);

    if (buyer && seller && buyer.id !== seller.id) {
      // Scout weakest line of buyer club
      const weakestLine: 'attackRating' | 'midfieldRating' | 'defenseRating' =
        buyer.attackRating <= buyer.midfieldRating && buyer.attackRating <= buyer.defenseRating
          ? 'attackRating'
          : buyer.midfieldRating <= buyer.defenseRating
            ? 'midfieldRating'
            : 'defenseRating';

      const lineLabelEn =
        weakestLine === 'attackRating'
          ? 'attack'
          : weakestLine === 'midfieldRating'
            ? 'midfield'
            : 'defense';
      const lineLabelTh =
        weakestLine === 'attackRating'
          ? 'แนวรุก'
          : weakestLine === 'midfieldRating'
            ? 'แดนกลาง'
            : 'แนวรับ';

      const starName = `${rng.pick(AI_PLAYER_FIRST)} ${rng.pick(AI_PLAYER_LAST)}`;
      const fee = Math.round((buyer.reputation * 28000 + rng.int(100, 950) * 1000) / 1000) * 1000;

      const nextBuyer: Club = {
        ...buyer,
        [weakestLine]: Math.min(96, buyer[weakestLine] + 1),
        budget: Math.max(50000, buyer.budget - Math.round(fee * 0.25)),
      };
      const nextSeller: Club = {
        ...seller,
        [weakestLine]: Math.max(42, seller[weakestLine] - 1),
        budget: seller.budget + Math.round(fee * 0.25),
      };
      clubs[buyer.id] = nextBuyer;
      clubs[seller.id] = nextSeller;

      const buyerTh = buyer.nameTh ?? buyer.name;
      const sellerTh = seller.nameTh ?? seller.name;
      const headlineEn = `AI SCOUTING: ${buyer.name} reinforce ${lineLabelEn} by signing ${starName} from ${seller.name} ($${(fee / 1000000).toFixed(1)}M).`;
      const headlineTh = enforceThaiBilateralSpacing(
        `ตลาด AI: ${buyerTh} เสริมคม${lineLabelTh}คว้า ${starName} จาก ${sellerTh} ค่าตัว ${(fee / 1000000).toFixed(1)}M`,
      );

      recentMoves.unshift({
        season: world.season,
        week: world.week,
        playerName: starName,
        fromClubId: seller.id,
        toClubId: buyer.id,
        fee,
        headlineEn,
        headlineTh,
      });
      newsAdditions.push({
        id: `news_ai_tr_${world.season}_${world.week}`,
        season: world.season,
        week: world.week,
        textEn: headlineEn,
        textTh: headlineTh,
      });
    }
  }

  // 2. Academy Wonderkid Promotions (every 4 weeks)
  if (world.week % 4 === 0) {
    const devClub = rng.pick(proClubs);
    const kidName = `${rng.pick(AI_PLAYER_FIRST)} ${rng.pick(AI_PLAYER_LAST)}`;
    clubs[devClub.id] = {
      ...devClub,
      attackRating: Math.min(96, devClub.attackRating + 1),
      reputation: Math.min(98, devClub.reputation + (devClub.reputation < 85 ? 1 : 0)),
    };
    const devTh = devClub.nameTh ?? devClub.name;
    newsAdditions.push({
      id: `news_ai_kid_${world.season}_${world.week}`,
      season: world.season,
      week: world.week,
      textEn: `ACADEMY GRADUATE: ${devClub.name} promote 17-year-old wonderkid ${kidName} to the senior squad.`,
      textTh: enforceThaiBilateralSpacing(
        `ดาวรุ่งแจ้งเกิด: ${devTh} ดันเด็กปั้นวัย 17 ปี ${kidName} ขึ้นชุดใหญ่เต็มตัว`,
      ),
    });
  }

  // 3. Manager Sackings & Tactical Overhauls for struggling clubs (every 5 weeks)
  if (world.week >= 10 && world.week % 5 === 0) {
    const targetLeague = rng.pick(world.leagues.filter((l) => l.tier >= 1 && l.standings.length >= 6));
    if (targetLeague) {
      const bottomRow = targetLeague.standings[targetLeague.standings.length - 1];
      const struggling = bottomRow ? clubs[bottomRow.clubId] : undefined;
      if (struggling && struggling.id !== playerClubId) {
        const newMgr = rng.pick(AI_MANAGER_NAMES);
        const newTac = rng.pick(AI_TACTICS);
        clubs[struggling.id] = {
          ...struggling,
          managerName: newMgr,
          tacticalStyle: newTac,
          managerPatience: 80,
          defenseRating: Math.min(94, struggling.defenseRating + 1),
        };
        const stTh = struggling.nameTh ?? struggling.name;
        newsAdditions.push({
          id: `news_ai_mgr_${world.season}_${world.week}`,
          season: world.season,
          week: world.week,
          textEn: `BOARDROOM SHAKEUP: ${struggling.name} appoint ${newMgr} to rescue their league campaign.`,
          textTh: enforceThaiBilateralSpacing(
            `เปลี่ยนกุนซือ! ${stTh} แต่งตั้ง ${newMgr} เข้ามากอบกู้สถานการณ์ท้ายตาราง`,
          ),
        });
      }
    }
  }

  return {
    ...world,
    clubs,
    aiReport: {
      recentMoves: recentMoves.slice(0, 12),
      lastProcessedWeek: weekStamp,
    },
    newsFeed: [...newsAdditions, ...world.newsFeed].slice(0, 24),
  };
}
