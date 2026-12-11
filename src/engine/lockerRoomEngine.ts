import { DREAM_TEAM_STAFF, isDreamTeamClub } from '../data/dreamTeamCatalog';
import { enforceThaiBilateralSpacing } from '../data/i18n';
import { createRng } from './prng';
import type {
  AiTeammate,
  AppearanceConfig,
  CareerMemory,
  CareerMemoryKind,
  Club,
  LockerRoomMessage,
  LockerRoomNpcRecord,
  LockerRoomReplyOption,
  LockerRoomState,
  MatchSession,
  NpcPersonalityArchetype,
  NpcRoleTag,
  PlayerRole,
  PlayerState,
  WorldState,
} from './types';

const MAX_LOCKER_CONTACTS = 15;
const MAX_CAREER_MEMORIES = 45;
const MAX_LOCKER_MESSAGES = 40;
const MAX_SHOWN_TEMPLATES = 28;

const DEFAULT_COACH_APPEARANCE: AppearanceConfig = {
  skinTone: 3,
  hairStyle: 6,
  hairColor: 2,
  facialHair: 4,
  eyebrowStyle: 2,
  eyeShape: 1,
  eyeColor: 1,
  faceShape: 2,
  accessory: 1,
};

function clampRel(val: number): number {
  return Math.max(-100, Math.min(100, Math.round(val)));
}

function clampStat(val: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

function inferTeammateArchetype(tm: AiTeammate): NpcPersonalityArchetype {
  if (tm.archetype) return tm.archetype;
  if (tm.name === 'Wai' || tm.name === 'Jeng') return 'cocky_rival';
  if (tm.name === 'Man' || tm.name === 'iPhone') return 'playful_joker';
  if (tm.name === 'Natee' || tm.name === 'Bonus' || tm.name === 'Smart') return 'quiet_pro';
  if (tm.name === 'Ohm' || tm.name === 'Ter') return 'fierce_captain';
  if (tm.name === 'Gino') return 'supportive_friend';
  if (tm.isRival) return 'cocky_rival';
  if (tm.relationship >= 68) return 'supportive_friend';
  if (tm.age >= 27) return 'fierce_captain';
  return 'quiet_pro';
}

function resolveDynamicRoleTag(
  baseTag: NpcRoleTag,
  relationship: number,
  isRival: boolean,
  role: PlayerRole | 'COACH',
): NpcRoleTag {
  if (role === 'COACH' || baseTag === 'coach') return 'coach';
  if (baseTag === 'captain') return 'captain';
  if (relationship <= -20) return 'tension';
  if (relationship >= 72) return 'best_friend';
  if (isRival || baseTag === 'position_rival') return 'position_rival';
  if (baseTag === 'mentor') return 'mentor';
  return 'teammate';
}

export function getArchetypeLabel(archetype: NpcPersonalityArchetype, lang: 'en' | 'th'): string {
  const map: Record<NpcPersonalityArchetype, { en: string; th: string }> = {
    playful_joker: { en: 'Joker', th: 'สายฮาประจำทีม' },
    quiet_pro: { en: 'Quiet Pro', th: 'มืออาชีพสายนิ่ง' },
    fierce_captain: { en: 'Fierce Leader', th: 'ผู้นำดุดัน' },
    cocky_rival: { en: 'Cocky Rival', th: 'คู่แข่งปากแจ๋ว' },
    supportive_friend: { en: 'Loyal Ally', th: 'เพื่อนซี้สายซัพพอร์ต' },
  };
  return lang === 'th' ? enforceThaiBilateralSpacing(map[archetype].th) : map[archetype].en;
}

export function getRoleTagLabel(roleTag: NpcRoleTag, lang: 'en' | 'th'): string {
  const map: Record<NpcRoleTag, { en: string; th: string }> = {
    best_friend: { en: 'Best Friend', th: 'เพื่อนซี้' },
    position_rival: { en: 'Position Rival', th: 'คู่แข่งแย่งตำแหน่ง' },
    mentor: { en: 'Mentor', th: 'รุ่นพี่ที่ปรึกษา' },
    captain: { en: 'Captain', th: 'กัปตันทีม' },
    tension: { en: 'Locker Tension', th: 'ตึงเครียด' },
    teammate: { en: 'Teammate', th: 'เพื่อนร่วมทีม' },
    coach: { en: 'Head Coach', th: 'หัวหน้าโค้ช' },
  };
  return lang === 'th' ? enforceThaiBilateralSpacing(map[roleTag].th) : map[roleTag].en;
}

export function createEmptyLockerRoomState(): LockerRoomState {
  return {
    contacts: [],
    messages: [],
    shownTemplateIds: [],
    unreadCount: 0,
  };
}

export function recordCareerMemory(
  player: PlayerState,
  input: Omit<CareerMemory, 'id'> & { id?: string },
): PlayerState {
  const existing = [...(player.careerMemories ?? [])];
  const id =
    input.id ??
    `mem_${input.kind}_s${input.season}_w${input.week}_${existing.length + 1}`;
  if (
    existing.some(
      (m) =>
        m.id === id ||
        (m.kind === input.kind &&
          m.season === input.season &&
          m.week === input.week &&
          m.npcName === input.npcName),
    )
  ) {
    return player;
  }
  const entry: CareerMemory = {
    ...input,
    id,
    summaryTh: enforceThaiBilateralSpacing(input.summaryTh),
  };
  const combined = [...existing, entry];
  if (combined.length > MAX_CAREER_MEMORIES) {
    // Keep highest-importance & most recent memories within 45 slots
    const sorted = [...combined].sort((a, b) => {
      const scoreA = a.importance * 10 + a.season * 2 + a.week * 0.05;
      const scoreB = b.importance * 10 + b.season * 2 + b.week * 0.05;
      return scoreB - scoreA;
    });
    const keptIds = new Set(sorted.slice(0, MAX_CAREER_MEMORIES).map((m) => m.id));
    return {
      ...player,
      careerMemories: combined.filter((m) => keptIds.has(m.id)),
    };
  }
  return {
    ...player,
    careerMemories: combined,
  };
}

export function syncLockerRoomContacts(player: PlayerState, world: WorldState): LockerRoomState {
  const currentState = player.lockerRoom ?? createEmptyLockerRoomState();
  const club: Club | undefined = world.clubs[player.contract.clubId];
  const clubName = club?.name ?? player.contract.clubId;
  const isDream = isDreamTeamClub(club ?? player.contract.clubId);

  const prevById = new Map<string, LockerRoomNpcRecord>();
  for (const c of currentState.contacts) {
    prevById.set(c.id, c);
  }

  const coachId = `coach_${player.contract.clubId}`;
  const coachName = isDream
    ? `Coach ${DREAM_TEAM_STAFF.managerName}`
    : club?.managerName ?? 'Head Coach';
  const prevCoach = prevById.get(coachId);
  const coachRel = prevCoach
    ? clampRel(Math.round((prevCoach.relationship + (player.managerTrust - 45) * 1.35) / 2))
    : clampRel(Math.round((player.managerTrust - 45) * 1.4));

  const coachRecord: LockerRoomNpcRecord = {
    id: coachId,
    name: coachName,
    role: 'COACH',
    archetype: isDream ? 'fierce_captain' : 'quiet_pro',
    roleTag: 'coach',
    relationship: coachRel,
    clubId: player.contract.clubId,
    clubName,
    stillSameClub: true,
    isDreamTeamCast: isDream,
    lastInteractedSeason: prevCoach?.lastInteractedSeason ?? world.season,
    lastInteractedWeek: prevCoach?.lastInteractedWeek ?? world.week,
    appearance: prevCoach?.appearance ?? DEFAULT_COACH_APPEARANCE,
  };

  // Priority-sort current squad mates so key Dream Team cast, position rivals, and best friends always fit inside 15
  const dreamPriorityNames = new Set(['Wai', 'Jeng', 'Man', 'Natee', 'Gino', 'Ohm', 'iPhone', 'Bonus', 'Smart']);
  const sortedTeammates = [...(world.teammates ?? [])].sort((a, b) => {
    const score = (tm: AiTeammate) => {
      let s = 0;
      if (isDream && dreamPriorityNames.has(tm.name)) s += 50;
      if (tm.isRival || tm.role === player.primaryRole) s += 30;
      if (tm.roleTag === 'best_friend' || tm.roleTag === 'captain') s += 25;
      if (prevById.has(tm.id)) s += 20;
      return s + tm.ovr * 0.2;
    };
    return score(b) - score(a);
  });

  const maxActiveSquad = Math.min(10, sortedTeammates.length);
  const activeRecords: LockerRoomNpcRecord[] = [coachRecord];
  for (const tm of sortedTeammates.slice(0, maxActiveSquad)) {
    const prev = prevById.get(tm.id);
    const rel = tm.relationship;
    const baseTag: NpcRoleTag = tm.roleTag ?? (tm.isRival ? 'position_rival' : 'teammate');
    const archetype = inferTeammateArchetype(tm);
    const roleTag = resolveDynamicRoleTag(baseTag, rel, tm.isRival, tm.role);
    activeRecords.push({
      id: tm.id,
      name: tm.name,
      role: tm.role,
      archetype,
      roleTag,
      relationship: clampRel(rel),
      clubId: player.contract.clubId,
      clubName,
      stillSameClub: true,
      isDreamTeamCast: isDream,
      lastInteractedSeason: prev?.lastInteractedSeason ?? world.season,
      lastInteractedWeek: prev?.lastInteractedWeek ?? world.week,
      appearance: tm.appearance,
    });
  }

  // Keep up to 4 notable former club contacts (best friends / fierce rivals / first coach)
  const activeIds = new Set(activeRecords.map((c) => c.id));
  const formerContacts = currentState.contacts
    .filter((c) => !activeIds.has(c.id))
    .map((c) => ({ ...c, stillSameClub: false }))
    .sort((a, b) => Math.abs(b.relationship) - Math.abs(a.relationship))
    .slice(0, Math.max(0, MAX_LOCKER_CONTACTS - activeRecords.length));

  return {
    ...currentState,
    contacts: [...activeRecords, ...formerContacts].slice(0, MAX_LOCKER_CONTACTS),
  };
}

type ThreadTemplate = {
  id: string;
  context: 'pre_match' | 'post_match' | 'hub';
  matchMemoryKinds?: CareerMemoryKind[];
  dreamCastNames?: string[];
  archetype?: NpcPersonalityArchetype | 'coach';
  requiresLoss?: boolean;
  requiresWin?: boolean;
  requiresPlayerScored?: boolean;
  requiresDrought?: boolean;
  build: (ctx: {
    speaker: LockerRoomNpcRecord;
    player: PlayerState;
    clubName: string;
    opponentName: string;
    memory?: CareerMemory;
    isDream: boolean;
  }) => {
    textEn: string;
    textTh: string;
    replies: LockerRoomReplyOption[];
  };
};

const LOCKER_TEMPLATES: ThreadTemplate[] = [
  // ================= MEMORY CALLBACK THREADS =================
  {
    id: 'mem_callback_debut_assist',
    context: 'hub',
    matchMemoryKinds: ['debut_goal_assist'],
    build: ({ speaker, player, memory }) => ({
      textEn: `Remember your debut week at ${memory?.clubName ?? 'our club'} when ${memory?.npcName ?? 'the squad'} cheered that breakthrough moment? Everyone still talks about it in training!`,
      textTh: `จำวันประเดิมสนามที่ ${memory?.clubName ?? 'สโมสร'} ได้ไหม ตอนนั้นเพื่อนร่วมทีมเฮกันลั่นสนามเลย ทุกวันนี้ในซ้อมยังพูดถึงจังหวะนั้นของ ${player.name} อยู่เลย`,
      replies: [
        {
          id: 'r_humble_mem',
          intent: 'stay_humble',
          labelEn: 'Stay Humble',
          labelTh: 'ถ่อมตัวและขอบคุณทีม',
          replyTextEn: 'Could not have done it without the pass. Let us chase an even bigger night this week!',
          replyTextTh: 'ถ้าไม่ได้บอลจากเพื่อนก็คงไม่เกิดจังหวะนั้นครับ สัปดาห์นี้มาสร้างโมเมนต์ที่ใหญ่กว่าเดิมกัน',
          followupNpcTextEn: `${speaker.name}: That attitude keeps the whole dressing room locked in. Respect!`,
          followupNpcTextTh: `${speaker.name}: ทัศนคติแบบนี้แหละที่ทำให้ห้องแต่งตัวเรารวมใจเป็นหนึ่ง นับถือเลยเพื่อน`,
          relationshipDelta: 6,
          moraleDelta: 4,
          chemistryDelta: 3,
        },
        {
          id: 'r_fire_mem',
          intent: 'fire_up',
          labelEn: 'Promise More Fireworks',
          labelTh: 'ปลุกใจล่าประตูเพิ่ม',
          replyTextEn: 'That debut was only the warm-up. Wait till you see what we cook up next match!',
          replyTextTh: 'นัดแรกแค่อุ่นเครื่องครับ รอดูนัดหน้าได้เลย เดี๋ยวจัดให้เดือดกว่าเดิมแน่นอน',
          followupNpcTextEn: `${speaker.name}: Love the confidence! Just keep making those runs for me.`,
          followupNpcTextTh: `${speaker.name}: ชอบความมั่นใจแบบนี้ ขอแค่วิ่งทำทางเหมือนเดิม เดี๋ยวจ่ายให้เอง`,
          relationshipDelta: 4,
          moraleDelta: 5,
          chemistryDelta: 2,
        },
      ],
    }),
  },
  {
    id: 'mem_callback_penalty_miss',
    context: 'pre_match',
    matchMemoryKinds: ['penalty_miss'],
    build: ({ speaker, memory }) => ({
      textEn: `Hey, about that missed penalty against ${memory?.opponentName ?? 'our rivals'} in Season ${memory?.season ?? 1}... shake it off. If we get a spot-kick today, are you stepping up again?`,
      textTh: `เฮ้ย เรื่องจุดโทษที่พลาดในเกมเจอ ${memory?.opponentName ?? 'คู่แข่ง'} ฤดูกาลที่ ${memory?.season ?? 1} อย่าเก็บมาคิดนะ ถ้าวันนี้ได้จุดโทษอีก นายกล้าเดินไปยิงซ้ำไหม`,
      replies: [
        {
          id: 'r_fire_pen',
          intent: 'fire_up',
          labelEn: 'Demand the Ball',
          labelTh: 'ขอยิงแก้ตัวทันที',
          replyTextEn: 'Hand me the ball without hesitation. I owe the fans a goal from the spot!',
          replyTextTh: 'ส่งบอลมาได้เลยไม่ต้องลังเล ผมติดค้างประตูแก้ตัวจากจุดโทษให้แฟนบอลอยู่',
          followupNpcTextEn: `${speaker.name}: Cold blooded. Back yourself 100% and bury it in the top corner.`,
          followupNpcTextTh: `${speaker.name}: ใจนิ่งมาก มั่นใจเต็ม 100 แล้วซัดเสียบสามเหลี่ยมไปเลย`,
          relationshipDelta: 5,
          moraleDelta: 6,
          chemistryDelta: 3,
        },
        {
          id: 'r_team_pen',
          intent: 'back_teammate',
          labelEn: 'Back Team Decision',
          labelTh: 'ให้ทีมและโค้ชตัดสินใจ',
          replyTextEn: 'Whoever feels sharpest in the moment takes it—winning matters more than my ego.',
          replyTextTh: 'ใครมั่นใจที่สุดตอนนั้นก็ยิงเลยครับ ชัยชนะของทีมสำคัญกว่าอีโก้ส่วนตัว',
          followupNpcTextEn: `${speaker.name}: Smart answer. We win as one unit out there.`,
          followupNpcTextTh: `${speaker.name}: ตอบได้ดีมาก พวกเราลงไปสู้และชนะไปด้วยกัน`,
          relationshipDelta: 7,
          moraleDelta: 3,
          chemistryDelta: 4,
          managerTrustDelta: 2,
        },
      ],
    }),
  },
  {
    id: 'mem_callback_comeback_win',
    context: 'post_match',
    matchMemoryKinds: ['comeback_win'],
    build: ({ speaker, opponentName, memory }) => ({
      textEn: `Still buzzing from that comeback mentality! Just like our Season ${memory?.season ?? 1} turnaround, this squad never folds even when things get ugly against ${opponentName}.`,
      textTh: `หัวใจนักสู้ของทีมเรามันสุดจริง เหมือนเกมคัมแบ็กในฤดูกาลที่ ${memory?.season ?? 1} เลย เจอ ${opponentName} หนักแค่ไหนพวกเราก็ไม่เคยยอมแพ้`,
      replies: [
        {
          id: 'r_back_squad',
          intent: 'back_teammate',
          labelEn: 'Praise Squad Grit',
          labelTh: 'ชื่นชมหัวใจเพื่อนร่วมทีม',
          replyTextEn: 'Everyone fought for every second ball. Proud to share a locker room with you lot!',
          replyTextTh: 'ทุกคนวิ่งสู้ทุกจังหวะบอลสองจริง ๆ ภูมิใจที่ได้อยู่ห้องแต่งตัวเดียวกับพวกนาย',
          followupNpcTextEn: `${speaker.name}: Squad chemistry is through the roof right now!`,
          followupNpcTextTh: `${speaker.name}: เคมีในทีมตอนนี้พุ่งทะลุเพดานไปแล้วเพื่อน`,
          relationshipDelta: 8,
          moraleDelta: 5,
          chemistryDelta: 5,
        },
        {
          id: 'r_stay_sharp',
          intent: 'stay_humble',
          labelEn: 'Remind About Starting Fast',
          labelTh: 'เตือนสติให้เริ่มเกมให้ไว',
          replyTextEn: 'Love the comeback spirit, though next game let us score first so Coach stops sweating!',
          replyTextTh: 'คัมแบ็กมันสะใจก็จริง แต่นัดหน้าขอขึ้นนำก่อนบ้างนะ สงสารหัวใจโค้ชข้างสนาม',
          followupNpcTextEn: `${speaker.name}: Haha fair point! First 15 minutes full throttle next week.`,
          followupNpcTextTh: `${speaker.name}: ฮ่า ๆ จริงของนาย นัดหน้าขอลุยเต็มสูบตั้งแต่ 15 นาทีแรกเลย`,
          relationshipDelta: 5,
          moraleDelta: 4,
          chemistryDelta: 3,
          managerTrustDelta: 2,
        },
      ],
    }),
  },
  {
    id: 'mem_callback_red_card',
    context: 'hub',
    matchMemoryKinds: ['red_card', 'dressing_room_clash'],
    build: ({ speaker, memory }) => ({
      textEn: `Real talk—after the heat from ${memory?.opponentName ?? 'that fierce clash'}, folks outside think our locker room has discipline issues. How are we answering on the pitch?`,
      textTh: `พูดกันตรง ๆ หลังจากดราม่าเกมเจอ ${memory?.opponentName ?? 'คู่ปรับ'} สื่อนอกมองว่าห้องแต่งตัวเราวินัยหลุด นายอยากตอบโต้ยังไงในสนาม`,
      replies: [
        {
          id: 'r_humble_disc',
          intent: 'stay_humble',
          labelEn: 'Own Mistake & Focus',
          labelTh: 'ยอมรับและคุมอารมณ์ให้ดีขึ้น',
          replyTextEn: 'I learned my lesson. Next match the only sparks will come from our passing and goals.',
          replyTextTh: 'ผมได้บทเรียนแล้วครับ นัดหน้าความดุดันทั้งหมดจะลงไปอยู่ที่การจ่ายบอลกับทำประตูเท่านั้น',
          followupNpcTextEn: `${speaker.name}: Big maturity move. Put the fire into the ball, not the ref.`,
          followupNpcTextTh: `${speaker.name}: โตขึ้นเยอะเลยเพื่อน เอาไฟไปลงที่ลูกฟุตบอลดีกว่าลงที่กรรมการ`,
          relationshipDelta: 6,
          moraleDelta: 3,
          chemistryDelta: 4,
          managerTrustDelta: 3,
        },
        {
          id: 'r_clap_back',
          intent: 'clap_back',
          labelEn: 'Defend Fighting Spirit',
          labelTh: 'สวนกลับสื่อที่วิจารณ์',
          replyTextEn: 'Let the pundits talk—nobody bullies our badge without getting a battle back!',
          replyTextTh: 'ปล่อยพวกนักวิจารณ์พูดไปเถอะ ไม่มีใครมาข่มตราประจำสโมสรเราได้ง่าย ๆ แน่นอน',
          followupNpcTextEn: `${speaker.name}: Fierce! Just stay on the pitch for 90 minutes, alright?`,
          followupNpcTextTh: `${speaker.name}: เดือดจัด ขอแค่อย่าโดนไล่ออกจนไม่ครบ 90 นาทีก็พอเพื่อน`,
          relationshipDelta: 2,
          moraleDelta: 5,
          chemistryDelta: 1,
        },
      ],
    }),
  },
  {
    id: 'mem_callback_trophy_or_final',
    context: 'pre_match',
    matchMemoryKinds: ['trophy_lift', 'cup_final_loss'],
    build: ({ speaker, memory }) => {
      const lostFinal = memory?.kind === 'cup_final_loss';
      return {
        textEn: lostFinal
          ? `I still think about that heartbreaker against ${memory?.opponentName ?? 'them'} in the final. Every training rep this week feels personal—ready to settle scores?`
          : `Nothing beats the roar from lifting silverware in ${memory?.clubName ?? 'our shirt'}. Remember that hunger—today we play like champions again!`,
        textTh: lostFinal
          ? `ผมยังไม่ลืมนัดชิงที่แพ้ ${memory?.opponentName ?? 'คู่แข่ง'} วันนั้นเลย ทุกจังหวะซ้อมสัปดาห์นี้มันเหมือนการเอาคืน พร้อมลงไปลุยเต็มที่ไหม`
          : `ไม่มีอะไรสุดยอดเท่าเสียงเฮตอนชูถ้วยกับ ${memory?.clubName ?? 'สโมสร'} อีกแล้ว จำความหิวกระหายนั้นไว้แล้วลงไปเล่นให้สมศักดิ์ศรีแชมป์กัน`,
        replies: [
          {
            id: 'r_fire_trophy',
            intent: 'fire_up',
            labelEn: 'Channel Hunger',
            labelTh: 'เปลี่ยนความแค้นเป็นพลัง',
            replyTextEn: 'Never forgetting that feeling. Leave everything on the grass today!',
            replyTextTh: 'ไม่มีวันลืมความรู้สึกนั้นครับ วันนี้ใส่หมดหน้าตักทุกวินาทีในสนามแน่นอน',
            followupNpcTextEn: `${speaker.name}: Goosebumps! Let us make noise from the first whistle.`,
            followupNpcTextTh: `${speaker.name}: ขนลุกเลยเพื่อน ลุยตั้งแต่เสียงนกหวีดแรกเลย`,
            relationshipDelta: 7,
            moraleDelta: 6,
            chemistryDelta: 4,
          },
          {
            id: 'r_cool_head',
            intent: 'stay_humble',
            labelEn: 'Preach Cold Precision',
            labelTh: 'เน้นความนิ่งและละเอียด',
            replyTextEn: 'Passion starts the engine, composure wins the 90th minute. Stay smart out there.',
            replyTextTh: 'แพสชันช่วยจุดไฟ แต่ความนิ่งจะพาเราคว้าชัยนาทีที่ 90 ครับ เล่นให้ละเอียดเข้าไว้',
            followupNpcTextEn: `${speaker.name}: Wise head on young shoulders. Let us execute the plan.`,
            followupNpcTextTh: `${speaker.name}: ความคิดสุขุมมากเพื่อน ทำตามแผนของทีมกันเลย`,
            relationshipDelta: 6,
            moraleDelta: 4,
            chemistryDelta: 3,
            managerTrustDelta: 3,
          },
        ],
      };
    },
  },

  // ================= DREAM TEAM NAMED CAST THREADS =================
  {
    id: 'drm_wai_trash_talk',
    context: 'pre_match',
    dreamCastNames: ['Wai'],
    build: ({ opponentName }) => ({
      textEn: `Wai dropped a voice note: "Oi rookie, ${opponentName}'s midfield moves in slow motion! Even my old zero-trophy club could pass circles around them—don't bottle your first touch today!"`,
      textTh: `หวาย ส่งข้อความเสียงมา: "เฮ้ยเด็กใหม่ กองกลาง ${opponentName} วิ่งอย่างกับภาพสโลว์โมชัน ทีมเก่าข้าที่ได้แชมป์ 0 ใบยังจ่ายทะลุช่องยับกว่านี้อีก วันนี้อย่าจับบอลลั่นให้ขายหน้าล่ะ"`,
      replies: [
        {
          id: 'r_wai_clap',
          intent: 'clap_back',
          labelEn: 'Clap Back at Wai',
          labelTh: 'แซว หวาย เรื่องแชมป์ 0 ใบ',
          replyTextEn: 'At least my career still has time to win real trophies, Wai! Watch me cook today.',
          replyTextTh: 'อย่างน้อยอาชีพผมยังเหลือเวลาคว้าแชมป์จริงอีกเยอะนะพี่ หวาย รอดูผมโชว์ฟอร์มวันนี้ได้เลย',
          followupNpcTextEn: 'Wai: HAHA! Bold mouth—okay, score one and I buy your coffee after full time!',
          followupNpcTextTh: 'หวาย: ฮ่า ๆ ปากดีใช้ได้ เอ้า ถ้ายิงได้สักลูกหลังเกมพี่เลี้ยงกาแฟเอง',
          relationshipDelta: 6,
          moraleDelta: 5,
          chemistryDelta: 2,
        },
        {
          id: 'r_wai_fire',
          intent: 'fire_up',
          labelEn: 'Challenge Him Together',
          labelTh: 'ท้า หวาย ลุยกลางสนามด้วยกัน',
          replyTextEn: 'Talk less, press more! Let us dominate that midfield together and shut everyone up.',
          replyTextTh: 'งั้นวันนี้เราสองคนไปคุมแดนกลางให้ ${opponentName} เล่นไม่ออกเลยดีกว่าพี่',
          followupNpcTextEn: 'Wai: Now you speak Dream Team language! Follow my press!',
          followupNpcTextTh: 'หวาย: พูดถูกใจแบบนี้สิสไตล์ ดรีมทีม ตามจังหวะเพรสพี่มาเลย',
          relationshipDelta: 8,
          moraleDelta: 5,
          chemistryDelta: 4,
        },
        {
          id: 'r_wai_humble',
          intent: 'stay_humble',
          labelEn: 'Stay Focused',
          labelTh: 'โฟกัสตามแท็กติกโค้ช',
          replyTextEn: 'No shortcuts against anyone. Let us respect the fixture and play Pathapee’s plan.',
          replyTextTh: 'ไม่ประมาทดีกว่าครับ เล่นตามแท็กติกของโค้ช ปฐพี ให้ชัวร์ที่สุด',
          followupNpcTextEn: 'Wai: Boring answer, kid... fine, just track your runner!',
          followupNpcTextTh: 'หวาย: ตอบซะเรียบร้อยเชียว... เออ ๆ อย่าลืมวิ่งตามตัวประกบด้วยล่ะ',
          relationshipDelta: -2,
          moraleDelta: 2,
          chemistryDelta: 2,
          managerTrustDelta: 2,
        },
      ],
    }),
  },
  {
    id: 'drm_jeng_pathapee_banter',
    context: 'post_match',
    dreamCastNames: ['Jeng'],
    build: ({ player, clubName }) => ({
      textEn: `Jeng smirked in the chat: "Coach Pathapee was halfway through another 1998 rainy-night story at halftime while ${clubName} needed goals! Rate my movement vs yours today, ${player.name}?"`,
      textTh: `เจ๋ง พิมพ์แซวในกลุ่ม: "พักครึ่งโค้ช ปฐพี เกือบเล่าตำนานปี 1998 กลางสายฝนอีกแล้ว ดีนะที่พวกเราช่วยกันเดินเกม ${player.name} ว่าจังหวะหาช่องของผมกับนายวันนี้ใครคมกว่ากัน"`,
      replies: [
        {
          id: 'r_jeng_back',
          intent: 'back_teammate',
          labelEn: 'Form Strike Pact',
          labelTh: 'จับมือสร้างคู่หูสุดคม',
          replyTextEn: 'Sharp movement, Jeng! Next match you drag the center-backs and I attack the blindside.',
          replyTextTh: 'หาช่องโคตรดีเลย เจ๋ง นัดหน้านายดึงตัวประกบให้ที เดี๋ยวผมสอดไปซัดเอง',
          followupNpcTextEn: 'Jeng: Deal! Defenders will not know who to mark at Daniel Golden Dome.',
          followupNpcTextTh: 'เจ๋ง: ดีลเลย กองหลังฝั่งตรงข้ามมีปวดหัวแน่ที่สนาม แดเนียล โกลเดน โดม',
          relationshipDelta: 7,
          moraleDelta: 4,
          chemistryDelta: 4,
        },
        {
          id: 'r_jeng_clap',
          intent: 'clap_back',
          labelEn: 'Friendly Competition',
          labelTh: 'ท้าดวลแย่งตัวจริง',
          replyTextEn: 'Keep smirking and I am taking your Starting XI spot before next month, Jeng!',
          replyTextTh: 'ยิ้มไว้ให้พอนะ เจ๋ง เดือนหน้าผมจะแซงยึดตัวจริงจากนายให้ดู',
          followupNpcTextEn: 'Jeng: Ooh spicy! Try catching my stats on the board first, rookie!',
          followupNpcTextTh: 'เจ๋ง: โอ้โห ดุเดือด แซงสถิติบนกระดานให้ได้ก่อนเถอะน้องใหม่',
          relationshipDelta: -3,
          moraleDelta: 5,
          chemistryDelta: 1,
          createsMemorySummaryEn: 'Sparked a fierce Starting XI rivalry pact in the Dream Team locker chat with Jeng.',
          createsMemorySummaryTh: 'เปิดศึกท้าชิงตำแหน่งตัวจริงกับ เจ๋ง ในแชทห้องแต่งตัว ดรีมทีม',
        },
      ],
    }),
  },
  {
    id: 'drm_gino_natee_man_chat',
    context: 'hub',
    dreamCastNames: ['Gino', 'Natee', 'Man'],
    build: () => ({
      textEn: `Gino sighed: "Zero percent battery again... meanwhile Man just did 14 stepovers in training without shooting, and Natee's first touch broke a water cooler! Ball Boy Film is laughing nonstop."`,
      textTh: `จีโน่ โอดครวญในแชท: "แบตในตัวเหลือ 0% อีกแล้ว... เมื่อกี้ มั่น ล็อกหลบในซ้อมไป 14 รอบแต่ยังไม่ยอมยิง ส่วน นที จับบอลกระเด็นไปโดนถังน้ำพัง เด็กเก็บบอล ฟิล์ม ขำไม่หยุดเลย"`,
      replies: [
        {
          id: 'r_gino_back',
          intent: 'back_teammate',
          labelEn: 'Boost Gino & Squad',
          labelTh: 'ให้กำลังใจ จีโน่ และเพื่อน',
          replyTextEn: 'Coffee and recovery stretch on me tonight, Gino! And Man—shoot first time once, I beg you!',
          replyTextTh: 'คืนนี้ผมเลี้ยงกาแฟฟื้นพลังให้เอง จีโน่ ส่วน มั่น ขอร้องลองยิงจังหวะเดียวสักทีเถอะเพื่อน',
          followupNpcTextEn: 'Gino: You are a real one! Battery back to 35% already.',
          followupNpcTextTh: 'จีโน่: นายนี่เพื่อนแท้จริง ๆ แบตเด้งขึ้นมา 35% ทันทีเลย',
          relationshipDelta: 8,
          moraleDelta: 4,
          chemistryDelta: 5,
        },
        {
          id: 'r_natee_fire',
          intent: 'fire_up',
          labelEn: 'Organize Extra Drills',
          labelTh: 'ชวนซ้อมจบสกอร์และจับบอล',
          replyTextEn: 'Stay 20 mins after training with me—let us turn those chaos drills into clean goals!',
          replyTextTh: 'หลังซ้อมอยู่ต่อกับผมอีก 20 นาทีเลยไหม มาปั้นจังหวะจบสกอร์กับจับบอลให้เนียนกริบ',
          followupNpcTextEn: 'Natee: Count me in! Wait till my first touch sticks like glue.',
          followupNpcTextTh: 'นที: เอาด้วยดิ รอดูเลยเดี๋ยวเฟิสต์ touch ผมจะนิ่งอย่างกับติดกาว',
          relationshipDelta: 6,
          moraleDelta: 3,
          chemistryDelta: 4,
          managerTrustDelta: 2,
        },
      ],
    }),
  },
  {
    id: 'drm_coach_pathapee_speech',
    context: 'pre_match',
    dreamCastNames: ['Coach Pathapee'],
    build: ({ opponentName }) => ({
      textEn: `Coach Pathapee posted a tactic board photo: "Sponsor Daniel and the Golden Dome crowd expect flair AND steel against ${opponentName}. No passenger minutes—prove you belong in this XI!"`,
      textTh: `โค้ช ปฐพี ส่งรูปกระดานแท็กติกเข้ากลุ่ม: "สปอนเซอร์ แดเนียล และแฟนบอลใน แดเนียล โกลเดน โดม คาดหวังทั้งเกมรุกเร้าใจและวินัยเกมรับในเกมเจอ ${opponentName} ห้ามเล่นเหยาะแหยะ พิสูจน์ให้เห็นว่าคุณคู่ควรกับตัวจริง"`,
      replies: [
        {
          id: 'r_pathapee_fire',
          intent: 'fire_up',
          labelEn: 'Pledge Full Effort',
          labelTh: 'รับปากทุ่มสุดตัวเพื่อทีม',
          replyTextEn: 'Understood Boss! Every sprint, every press, every duel—we will leave it all out there.',
          replyTextTh: 'รับทราบครับโค้ช ทุกจังหวะสปรินต์ ทุกการเพรสซิ่ง พวกเราจะทุ่มหมดหน้าตักครับ',
          followupNpcTextEn: 'Coach Pathapee: Good! Remember 1998—Wait, save the speech for the tunnel!',
          followupNpcTextTh: 'โค้ช ปฐพี: ดีมาก จำเกมปี 1998 ได้ไหม... เดี๋ยวเก็บไว้เล่าในอุโมงค์ก่อนลงสนามดีกว่า',
          relationshipDelta: 6,
          moraleDelta: 5,
          chemistryDelta: 3,
          managerTrustDelta: 4,
        },
        {
          id: 'r_pathapee_humble',
          intent: 'stay_humble',
          labelEn: 'Ask Tactical Detail',
          labelTh: 'ถามจุดเน้นแท็กติกเพิ่ม',
          replyTextEn: 'Should I drift half-space to link with Jeng & iPhone or hold width on transitions?',
          replyTextTh: 'จังหวะเปลี่ยนเกมจากรับเป็นรุก ให้ผมขยับเข้าฮาล์ฟสเปซเชื่อมกับ เจ๋ง และ ไอโฟน หรือถ่างริมเส้นดีครับ',
          followupNpcTextEn: 'Coach Pathapee: Sharp question! Attack the half-space when Wai switches play.',
          followupNpcTextTh: 'โค้ช ปฐพี: ถามตรงจุดมาก สอดเข้าฮาล์ฟสเปซทันทีตอน หวาย เปลี่ยนแกนบอลเลย',
          relationshipDelta: 7,
          moraleDelta: 3,
          chemistryDelta: 3,
          managerTrustDelta: 5,
        },
      ],
    }),
  },

  // ================= GENERIC ARCHETYPE THREADS (ALL CLUBS) =================
  {
    id: 'arch_joker_pre',
    context: 'pre_match',
    archetype: 'playful_joker',
    build: ({ speaker, opponentName }) => ({
      textEn: `${speaker.name} sent a sticker pack: "Bet ${opponentName}'s defenders had nightmares watching our highlight clips last night! Who is scoring first today?"`,
      textTh: `${speaker.name} ส่งสติกเกอร์รัว ๆ: "พนันเลยว่ากองหลัง ${opponentName} เมื่อคืนนอนฝันร้ายแน่ วันนี้ใครจะเป็นคนเปิดสกอร์แรกของทีม"`,
      replies: [
        {
          id: 'r_joker_fire',
          intent: 'fire_up',
          labelEn: 'Call Your Shot',
          labelTh: 'มั่นใจขอเปิดสกอร์แรก',
          replyTextEn: 'Put a crisp ball in the box and I am sliding right in front of the away end!',
          replyTextTh: 'เปิดบอลเข้ากรอบมาให้แม่น เดี๋ยวผมพุ่งเข้าฮอสให้แฟนบอลเฮทั้งสนามเอง',
          followupNpcTextEn: `${speaker.name}: Screenshot taken! Better deliver on that promise!`,
          followupNpcTextTh: `${speaker.name}: แคปหน้าจอไว้แล้วนะเพื่อน ห้ามเบี้ยวสัญญาเด็ดขาด`,
          relationshipDelta: 6,
          moraleDelta: 5,
          chemistryDelta: 3,
        },
        {
          id: 'r_joker_team',
          intent: 'back_teammate',
          labelEn: 'Back the Whole Squad',
          labelTh: 'เชียร์เพื่อนร่วมทีมทุกคน',
          replyTextEn: 'Do not care who scores—just get those three points so the bus ride home blasts music!',
          replyTextTh: 'ใครยิงก็ได้ครับ ขอแค่เก็บ 3 แต้มกลับบ้านให้รถบัสทีมเปิดเพลงฉลองกันสนุกก็พอ',
          followupNpcTextEn: `${speaker.name}: Playlist is already queued! Let us go get the dub.`,
          followupNpcTextTh: `${speaker.name}: จัดเพลย์ลิสต์รอไว้แล้วเพื่อน ลุยคว้าชัยชนะกัน`,
          relationshipDelta: 7,
          moraleDelta: 4,
          chemistryDelta: 4,
        },
      ],
    }),
  },
  {
    id: 'arch_captain_rally',
    context: 'pre_match',
    archetype: 'fierce_captain',
    build: ({ speaker, clubName, opponentName }) => ({
      textEn: `${speaker.name} pinned a message: "Boots laced, phones away soon. ${opponentName} thinks ${clubName} is soft away from home. First 10 minutes we win every second ball!"`,
      textTh: `${speaker.name} ปักหมุดข้อความ: "เช็กสตั๊ดให้เรียบร้อย ใกล้เวลาลงสนามแล้ว ${opponentName} คิดว่า ${clubName} ใจไม่ถึงเวลาเจอเกมหนัก 10 นาทีแรกต้องเก็บจังหวะบอลสองให้หมด"`,
      replies: [
        {
          id: 'r_cap_fire',
          intent: 'fire_up',
          labelEn: 'Echo Captain Rally',
          labelTh: 'ขานรับคำปลุกใจกัปตัน',
          replyTextEn: 'Right behind you Skipper! Nobody outworks us today.',
          replyTextTh: 'ลุยตามหลังกัปตันเต็มที่ครับ วันนี้ไม่มีทางยอมให้ใครขยันกว่าเราแน่นอน',
          followupNpcTextEn: `${speaker.name}: That is the voice I wanted to hear. Follow my lead!`,
          followupNpcTextTh: `${speaker.name}: นี่แหละเสียงที่อยากได้ยิน ตามผมลงสนามเลย`,
          relationshipDelta: 7,
          moraleDelta: 6,
          chemistryDelta: 4,
        },
        {
          id: 'r_cap_humble',
          intent: 'stay_humble',
          labelEn: 'Focus on Shape',
          labelTh: 'เน้นวินัยและระยะห่างเกมรับ',
          replyTextEn: 'Compact lines, smart pressing traps—we will choke out their rhythm early.',
          replyTextTh: 'ยืนโซนให้แน่นแล้วบีบเพรสเป็นจังหวะครับ เราจะตัดเกมรุกพวกเขาตั้งแต่ต้นเกม',
          followupNpcTextEn: `${speaker.name}: Discipline wins ugly battles. Stay switched on!`,
          followupNpcTextTh: `${speaker.name}: วินัยคือกุญแจสำคัญในเกมใหญ่ รักษาสมาธิไว้ตลอดเกม`,
          relationshipDelta: 5,
          moraleDelta: 4,
          chemistryDelta: 3,
          managerTrustDelta: 2,
        },
      ],
    }),
  },
  {
    id: 'arch_rival_challenge',
    context: 'hub',
    archetype: 'cocky_rival',
    build: ({ speaker }) => ({
      textEn: `${speaker.name} tagged you in the group: "Saw the coach checking training stats earlier. Hope your legs are ready because I am not giving up my minutes easily!"`,
      textTh: `${speaker.name} แท็กชื่อคุณในกลุ่ม: "เห็นโค้ชเช็กสถิติซ้อมเมื่อเช้าอยู่นะ หวังว่าขาจะยังฟิตเพราะผมไม่มีวันปล่อยตำแหน่งตัวจริงให้ใครง่าย ๆ หรอก"`,
      replies: [
        {
          id: 'r_riv_clap',
          intent: 'clap_back',
          labelEn: 'Accept the Duel',
          labelTh: 'รับคำท้าดวลในสนามซ้อม',
          replyTextEn: 'May the sharpest player start—bring your best on the pitch, not just the group chat!',
          replyTextTh: 'ใครคมกว่าก็ได้ลงครับ เอาไว้ไปวัดกันในสนามซ้อมดีกว่าคุยในแชทเยอะเลย',
          followupNpcTextEn: `${speaker.name}: Respect! Tomorrow's 5v5 scrimmage is going to be war.`,
          followupNpcTextTh: `${speaker.name}: จัดไปเลย พรุ่งนี้ซ้อมแบ่งข้าง 5 ต่อ 5 เดือดแน่นอน`,
          relationshipDelta: -4,
          moraleDelta: 5,
          chemistryDelta: 0,
        },
        {
          id: 'r_riv_back',
          intent: 'back_teammate',
          labelEn: 'Push Both Higher',
          labelTh: 'ชวนผลักดันกันเพื่อทีม',
          replyTextEn: 'Healthy competition makes both of us sharper. Together we lift the whole club.',
          replyTextTh: 'การแข่งขันทำให้เราเก่งขึ้นทั้งคู่ครับ สุดท้ายสโมสรก็ได้ประโยชน์เต็ม ๆ',
          followupNpcTextEn: `${speaker.name}: Fair enough... I still want more goals than you though!`,
          followupNpcTextTh: `${speaker.name}: ก็มีเหตุผล... แต่ยังไงผมก็ต้องยิงให้เยอะกว่านายอยู่ดี`,
          relationshipDelta: 6,
          moraleDelta: 3,
          chemistryDelta: 4,
        },
      ],
    }),
  },
  {
    id: 'arch_post_win_friend',
    context: 'post_match',
    requiresWin: true,
    archetype: 'supportive_friend',
    build: ({ speaker, opponentName, player }) => ({
      textEn: `${speaker.name} posted a dressing-room celebration selfie: "Huge win over ${opponentName}! ${player.name}, that shift you put in had the whole away stand chanting!"`,
      textTh: `${speaker.name} ลงรูปเซลฟีฉลองในห้องแต่งตัว: "ชัยชนะเหนือ ${opponentName} โคตรสะใจ ${player.name} วันนี้นายทุ่มสุดตัวจนแฟนบอลตะโกนชื่อไม่หยุดเลย"`,
      replies: [
        {
          id: 'r_win_back',
          intent: 'back_teammate',
          labelEn: 'Celebrate Together',
          labelTh: 'ฉลองร่วมกับเพื่อนทุกคน',
          replyTextEn: 'Massive shift from everyone! Recovery shake, ice bath, then celebrate properly.',
          replyTextTh: 'ทุกคนช่วยกันเล่นสุดยอดมาก ดื่มเชกฟื้นฟู แช่น้ำแข็ง แล้วค่อยฉลองกันเต็มที่ครับ',
          followupNpcTextEn: `${speaker.name}: Best squad chemistry I have ever felt!`,
          followupNpcTextTh: `${speaker.name}: บรรยากาศในทีมดีที่สุดเท่าที่เคยเจอมาเลยเพื่อน`,
          relationshipDelta: 8,
          moraleDelta: 6,
          chemistryDelta: 5,
        },
        {
          id: 'r_win_humble',
          intent: 'stay_humble',
          labelEn: 'Already Eyeing Next Week',
          labelTh: 'มองต่อเกมหน้าไม่ประมาท',
          replyTextEn: 'Enjoy tonight, then reset tomorrow morning—the table does not pause for anyone.',
          replyTextTh: 'คืนนี้ดีใจได้เต็มที่ แต่พรุ่งนี้เช้าลุยซ้อมต่อทันทีครับ ลีกยังไม่จบง่าย ๆ',
          followupNpcTextEn: `${speaker.name}: Pure pro mindset. Glad you are on our side.`,
          followupNpcTextTh: `${speaker.name}: มายด์เซ็ตมืออาชีพตัวจริง ดีใจที่มีนายอยู่ในทีม`,
          relationshipDelta: 5,
          moraleDelta: 4,
          chemistryDelta: 3,
          managerTrustDelta: 3,
        },
      ],
    }),
  },
  {
    id: 'arch_post_loss_quiet',
    context: 'post_match',
    requiresLoss: true,
    archetype: 'quiet_pro',
    build: ({ speaker, opponentName }) => ({
      textEn: `${speaker.name} broke the silence: "Tough loss to ${opponentName}. Nobody feels good right now, so let us talk honestly before things fester inside the dressing room."`,
      textTh: `${speaker.name} พิมพ์ขึ้นมากลางความเงียบ: "แพ้ ${opponentName} วันนี้เจ็บใจจริง ๆ ทุกคนรู้สึกแย่เหมือนกันหมด มาคุยกันตรง ๆ ดีกว่าปล่อยให้ความอึดอัดค้างในห้องแต่งตัว"`,
      replies: [
        {
          id: 'r_loss_back',
          intent: 'back_teammate',
          labelEn: 'Shoulder Blame Together',
          labelTh: 'ร่วมรับผิดชอบและปลอบทีม',
          replyTextEn: 'No finger-pointing. We win together, we lose together—next week we respond.',
          replyTextTh: 'ไม่ต้องโทษใครครับ พวกเราชนะด้วยกันก็แพ้ด้วยกัน สัปดาห์หน้ากลับมาทวงคืนแน่นอน',
          followupNpcTextEn: `${speaker.name}: Needed that calm voice tonight. Back to work tomorrow.`,
          followupNpcTextTh: `${speaker.name}: ขอบคุณเสียงที่ช่วยดึงสติทีมคืนนี้นะ พรุ่งนี้ลุยซ้อมใหม่`,
          relationshipDelta: 7,
          moraleDelta: 6,
          chemistryDelta: 4,
          managerTrustDelta: 2,
        },
        {
          id: 'r_loss_fire',
          intent: 'fire_up',
          labelEn: 'Demand Higher Standards',
          labelTh: 'ปลุกใจยกระดับมาตรฐานทีม',
          replyTextEn: 'Not good enough today—let us burn this anger into double intensity on Monday!',
          replyTextTh: 'วันนี้ยังไม่ดีพอจริงครับ เอาความเจ็บใจนี้ไปเร่งความเข้มข้นในสนามซ้อมวันจันทร์เลย',
          followupNpcTextEn: `${speaker.name}: Agreed. Standards have to jump starting Monday morning.`,
          followupNpcTextTh: `${speaker.name}: เห็นด้วยเต็มร้อย วันจันทร์เช้ามาตรฐานซ้อมต้องดุดันกว่านี้`,
          relationshipDelta: 4,
          moraleDelta: 4,
          chemistryDelta: 2,
          managerTrustDelta: 3,
        },
      ],
    }),
  },
  {
    id: 'arch_post_scorer_praise',
    context: 'post_match',
    requiresPlayerScored: true,
    build: ({ speaker, player }) => ({
      textEn: `${speaker.name} sent fire icons in text: "${player.name} put on a clinic in front of goal! Wait till the pundits replay that finish tonight!"`,
      textTh: `${speaker.name} พิมพ์ชื่นชมไม่หยุด: "${player.name} วันนี้จบสกอร์โคตรคม คืนนี้นักวิเคราะห์บอลต้องเปิดรีเพลย์ลูกนั้นซ้ำเป็นสิบรอบแน่"`,
      replies: [
        {
          id: 'r_score_back',
          intent: 'back_teammate',
          labelEn: 'Credit the Assist',
          labelTh: 'ยกเครดิตให้คนจ่ายบอล',
          replyTextEn: 'That service made my job easy—half that goal belongs to the assist!',
          replyTextTh: 'บอลที่จ่ายมาให้มันสวยจนยิงง่ายครับ ครึ่งหนึ่งของประตูนี้เป็นของคนจ่ายเลย',
          followupNpcTextEn: `${speaker.name}: Always looking out for the boys! Keep finding those pockets.`,
          followupNpcTextTh: `${speaker.name}: ให้เครดิตเพื่อนแบบนี้รักตายเลย วิ่งหาพื้นที่แบบนี้อีกนะ`,
          relationshipDelta: 8,
          moraleDelta: 5,
          chemistryDelta: 5,
        },
        {
          id: 'r_score_fire',
          intent: 'fire_up',
          labelEn: 'Hunger for More',
          labelTh: 'ยังไม่พอใจ ขอล่าเพิ่มอีก',
          replyTextEn: 'Feels great, and I already spotted two more spaces we can exploit next weekend!',
          replyTextTh: 'ดีใจมากครับ และผมเห็นจุดอ่อนคู่แข่งเพิ่มอีกสองจุดไว้เจาะเกมหน้าแล้วด้วย',
          followupNpcTextEn: `${speaker.name}: Relentless! Golden Boot form incoming.`,
          followupNpcTextTh: `${speaker.name}: กระหายชัยชนะไม่หยุดจริง ๆ ฟอร์มดาวซัลโวมาแน่`,
          relationshipDelta: 5,
          moraleDelta: 5,
          chemistryDelta: 3,
        },
      ],
    }),
  },
  {
    id: 'arch_drought_support',
    context: 'hub',
    requiresDrought: true,
    build: ({ speaker, player }) => ({
      textEn: `${speaker.name} messaged privately before group banter: "Fans are counting matches since your last goal or assist, ${player.name}. Stay out of the comment sections—the ball will drop for you soon!"`,
      textTh: `${speaker.name} ทักให้กำลังใจ: "สื่อเริ่มนับจำนวนนัดที่ ${player.name} ยิงและจ่ายไม่ได้แล้วนะ อย่าไปอ่านคอมเมนต์ลบเลย เชื่อเถอะเดี๋ยวจังหวะดี ๆ ก็กลับมา"`,
      replies: [
        {
          id: 'r_drought_humble',
          intent: 'stay_humble',
          labelEn: 'Stay Grounded',
          labelTh: 'ขอบคุณและตั้งใจซ้อม',
          replyTextEn: 'Appreciate you having my back. Putting in extra finishing work after training.',
          replyTextTh: 'ขอบคุณที่คอยหนุนหลังครับ หลังซ้อมผมจะอยู่ยิงประตูซ้ำอีกชุดใหญ่เลย',
          followupNpcTextEn: `${speaker.name}: I will stay after training to feed crosses for you!`,
          followupNpcTextTh: `${speaker.name}: เดี๋ยวผมอยู่ซ้อมเปิดบอลให้ยิงด้วยอีกแรงนะเพื่อน`,
          relationshipDelta: 9,
          moraleDelta: 7,
          chemistryDelta: 4,
        },
        {
          id: 'r_drought_clap',
          intent: 'fire_up',
          labelEn: 'Vow Breakout Game',
          labelTh: 'ลั่นวาจาปลดล็อกนัดหน้า',
          replyTextEn: 'Next match that drought ends in emphatic style. Watch this space!',
          replyTextTh: 'นัดหน้าสถิติปืนฝืดจะจบลงแบบสะใจแน่นอน รอดูได้เลยครับ',
          followupNpcTextEn: `${speaker.name}: That spark in your eyes is back! Go smash it.`,
          followupNpcTextTh: `${speaker.name}: แววตานักล่ากลับมาแล้ว ลุยให้สุดเลยเพื่อน`,
          relationshipDelta: 5,
          moraleDelta: 6,
          chemistryDelta: 2,
        },
      ],
    }),
  },
  {
    id: 'arch_coach_tactical_check',
    context: 'hub',
    archetype: 'coach',
    build: ({ speaker, player, clubName }) => ({
      textEn: `${speaker.name} shared notes with the squad: "Video session shows our transition spacing at ${clubName} needs sharper discipline. ${player.name}, how are the legs feeling this week?"`,
      textTh: `${speaker.name} ส่งบันทึกการซ้อมเข้าแชท: "ดูวิดีโอแล้วยังต้องปรับระยะห่างจังหวะสวนกลับของ ${clubName} ให้เนียนกว่านี้ ${player.name} สภาพร่างกายสัปดาห์นี้เป็นไงบ้าง"`,
      replies: [
        {
          id: 'r_coach_ready',
          intent: 'fire_up',
          labelEn: '100% Ready Boss',
          labelTh: 'พร้อมลุยเต็มร้อยครับโค้ช',
          replyTextEn: 'Legs feel electric, Coach. Ready for 90 minutes whenever you call my number!',
          replyTextTh: 'ขาล้าไม่มีเลยครับโค้ช พร้อมลงลุยเต็ม 90 นาทีทุกเมื่อที่ทีมต้องการ',
          followupNpcTextEn: `${speaker.name}: That is what I need to hear. Keep sharpening those details.`,
          followupNpcTextTh: `${speaker.name}: ดีมาก รักษาความฟิตและความละเอียดแบบนี้ต่อไป`,
          relationshipDelta: 5,
          moraleDelta: 3,
          chemistryDelta: 2,
          managerTrustDelta: 4,
        },
        {
          id: 'r_coach_tactic',
          intent: 'stay_humble',
          labelEn: 'Share Honest Feedback',
          labelTh: 'เสนอความเห็นเรื่องจังหวะทีม',
          replyTextEn: 'If our wingers tuck inside slightly earlier, our counters will open way cleaner lanes.',
          replyTextTh: 'ถ้าปีกขยับหุบเข้าในเร็วขึ้นอีกนิด จังหวะสวนกลับของทีมจะเปิดช่องสวยขึ้นมากครับโค้ช',
          followupNpcTextEn: `${speaker.name}: Smart tactical read. I will test that in Thursday’s drill.`,
          followupNpcTextTh: `${speaker.name}: อ่านเกมเฉียบดี เดี๋ยววันพฤหัสฯ ลองปรับซ้อมตามนี้ดู`,
          relationshipDelta: 6,
          moraleDelta: 3,
          chemistryDelta: 3,
          managerTrustDelta: 5,
        },
      ],
    }),
  },
  {
    id: 'arch_hub_dinner',
    context: 'hub',
    build: ({ speaker, clubName }) => ({
      textEn: `${speaker.name} dropped a poll: "Team hotpot dinner after Thursday recovery session at ${clubName}! Who is picking up the grill duty?"`,
      textTh: `${speaker.name} ตั้งโพลในกลุ่ม: "หลังซ้อมฟื้นฟูวันพฤหัสฯ นี้ไปกินหมูกระทะรวมทีม ${clubName} กันไหม ใครอาสาเป็นมือปิ้งประจำโต๊ะ"`,
      replies: [
        {
          id: 'r_dinner_back',
          intent: 'back_teammate',
          labelEn: 'Join the Feast',
          labelTh: 'ร่วมวงสานสัมพันธ์เต็มที่',
          replyTextEn: 'Count me in! Nothing builds chemistry faster than sharing dinner with the boys.',
          replyTextTh: 'ไปด้วยแน่นอนครับ ไม่มีอะไรสร้างทีมเวิร์กได้ดีเท่าการนั่งกินข้าวด้วยกันแล้ว',
          followupNpcTextEn: `${speaker.name}: Let us reserve the biggest table in town!`,
          followupNpcTextTh: `${speaker.name}: จองโต๊ะใหญ่สุดในร้านรอเลยเพื่อน`,
          relationshipDelta: 7,
          moraleDelta: 5,
          chemistryDelta: 5,
        },
        {
          id: 'r_dinner_humble',
          intent: 'stay_humble',
          labelEn: 'Drop By Briefly (Diet)',
          labelTh: 'แวะทักทายแล้วคุมโภชนาการ',
          replyTextEn: 'I will come hang out and drink water—watching macros ahead of matchday!',
          replyTextTh: 'เดี๋ยวแวะไปคุยเฮฮาด้วยครับ แต่ขอคุมอาหารโปรตีนไว้ก่อนแข่งนะ',
          followupNpcTextEn: `${speaker.name}: Disciplined machine! We will grill extra chicken breast for you.`,
          followupNpcTextTh: `${speaker.name}: สายเป๊ะตัวจริง เดี๋ยวปิ้งอกไก่พิเศษไว้ให้เลย`,
          relationshipDelta: 5,
          moraleDelta: 3,
          chemistryDelta: 3,
          managerTrustDelta: 2,
        },
      ],
    }),
  },
];

function findSpeakerForTemplate(
  tpl: ThreadTemplate,
  contacts: LockerRoomNpcRecord[],
  rng: ReturnType<typeof createRng>,
): LockerRoomNpcRecord | undefined {
  const active = contacts.filter((c) => c.stillSameClub);
  const pool = active.length > 0 ? active : contacts;
  if (pool.length === 0) return undefined;

  if (tpl.dreamCastNames && tpl.dreamCastNames.length > 0) {
    const matched = pool.filter((c) =>
      tpl.dreamCastNames!.some(
        (n) => c.name.toLowerCase() === n.toLowerCase() || c.name.toLowerCase().includes(n.toLowerCase()),
      ),
    );
    if (matched.length > 0) return rng.pick(matched);
    return undefined;
  }

  if (tpl.archetype === 'coach') {
    return pool.find((c) => c.role === 'COACH');
  }

  if (tpl.archetype) {
    const matched = pool.filter((c) => c.role !== 'COACH' && c.archetype === tpl.archetype);
    if (matched.length > 0) return rng.pick(matched);
  }

  const playersOnly = pool.filter((c) => c.role !== 'COACH');
  return playersOnly.length > 0 ? rng.pick(playersOnly) : pool[0];
}

export function generateLockerRoomThread(params: {
  player: PlayerState;
  world: WorldState;
  context: 'pre_match' | 'post_match' | 'hub';
  session?: MatchSession;
  seed?: string;
  forceRefresh?: boolean;
}): PlayerState {
  const { player, world, context, session, forceRefresh = false } = params;
  const rng = createRng(params.seed ?? `LOCKER::${world.seed}::s${world.season}::w${world.week}::${context}`);
  const synced = syncLockerRoomContacts(player, world);
  const seasonWeekKey = `${world.season}_${world.week}_${context}`;

  if (!forceRefresh && synced.lastThreadSeasonWeek === seasonWeekKey) {
    return { ...player, lockerRoom: synced };
  }

  const club = world.clubs[player.contract.clubId];
  const clubName = club?.name ?? player.contract.clubId;
  const isDream = isDreamTeamClub(club ?? player.contract.clubId);

  let opponentName = 'our rivals';
  if (session) {
    opponentName = session.isHomeUser ? session.awayClub.name : session.homeClub.name;
  } else {
    const nextFix = world.fixtures
      .filter(
        (f) =>
          !f.played &&
          f.week >= world.week &&
          (f.homeClubId === player.contract.clubId || f.awayClubId === player.contract.clubId),
      )
      .sort((a, b) => a.week - b.week)[0];
    if (nextFix) {
      const oppId =
        nextFix.homeClubId === player.contract.clubId ? nextFix.awayClubId : nextFix.homeClubId;
      opponentName = world.clubs[oppId]?.name ?? opponentName;
    }
  }

  const memories = player.careerMemories ?? [];
  const shownSet = new Set(synced.shownTemplateIds ?? []);

  const userGoals = session
    ? session.isHomeUser
      ? session.homeGoals
      : session.awayGoals
    : 0;
  const oppGoals = session
    ? session.isHomeUser
      ? session.awayGoals
      : session.homeGoals
    : 0;
  const didWin = Boolean(session && userGoals > oppGoals);
  const didLose = Boolean(session && userGoals < oppGoals);
  const didScore = Boolean(session && session.playerGoals > 0);
  const inDrought = (player.matchesWithoutGoalOrAssist ?? 0) >= 4;

  // Score and filter candidate templates
  const candidates: { tpl: ThreadTemplate; speaker: LockerRoomNpcRecord; memory?: CareerMemory; weight: number }[] = [];

  for (const tpl of LOCKER_TEMPLATES) {
    if (tpl.context !== context) continue;
    if (tpl.requiresWin && !didWin) continue;
    if (tpl.requiresLoss && !didLose) continue;
    if (tpl.requiresPlayerScored && !didScore) continue;
    if (tpl.requiresDrought && !inDrought) continue;

    let matchedMemory: CareerMemory | undefined;
    if (tpl.matchMemoryKinds && tpl.matchMemoryKinds.length > 0) {
      const memPool = memories.filter((m) => tpl.matchMemoryKinds!.includes(m.kind));
      if (memPool.length === 0) continue;
      matchedMemory = memPool[memPool.length - 1];
    }

    const speaker = findSpeakerForTemplate(tpl, synced.contacts, rng);
    if (!speaker) continue;

    const alreadyShown = shownSet.has(tpl.id);
    // Strong preference for unseen templates and memory callbacks
    let weight = alreadyShown ? 1 : 20;
    if (matchedMemory) weight += 25;
    if (tpl.dreamCastNames && isDream) weight += 15;
    if (tpl.requiresDrought && inDrought) weight += 18;

    candidates.push({ tpl, speaker, memory: matchedMemory, weight });
  }

  if (candidates.length === 0) {
    // Fallback to any template for current context ignoring shownSet
    for (const tpl of LOCKER_TEMPLATES) {
      const speaker = findSpeakerForTemplate(tpl, synced.contacts, rng);
      if (speaker) {
        candidates.push({ tpl, speaker, weight: 5 });
      }
    }
  }

  if (candidates.length === 0) {
    return { ...player, lockerRoom: synced };
  }

  // Pick 1 primary interactive thread (and optionally 1 quick follow-up banter without overwriting)
  candidates.sort((a, b) => b.weight - a.weight);
  const topPool = candidates.slice(0, Math.min(4, candidates.length));
  const picked = rng.pick(topPool);
  const built = picked.tpl.build({
    speaker: picked.speaker,
    player,
    clubName,
    opponentName,
    memory: picked.memory,
    isDream,
  });

  const newMessage: LockerRoomMessage = {
    id: `lmsg_${world.season}_${world.week}_${context}_${picked.tpl.id}_${synced.messages.length + 1}`,
    templateId: picked.tpl.id,
    season: world.season,
    week: world.week,
    context,
    speakerId: picked.speaker.id,
    speakerName: picked.speaker.name,
    speakerRole: picked.speaker.role,
    archetype: picked.speaker.archetype,
    roleTag: picked.speaker.roleTag,
    clubId: player.contract.clubId,
    textEn: built.textEn,
    textTh: enforceThaiBilateralSpacing(built.textTh),
    memoryCallbackId: picked.memory?.id,
    memoryCallbackLabelEn: picked.memory
      ? `Memory: S${picked.memory.season} W${picked.memory.week}`
      : undefined,
    memoryCallbackLabelTh: picked.memory
      ? enforceThaiBilateralSpacing(`ความทรงจำ: ฤดูกาล ${picked.memory.season} สัปดาห์ ${picked.memory.week}`)
      : undefined,
    appearance: picked.speaker.appearance,
    replyOptions: built.replies.map((r) => ({
      ...r,
      labelTh: enforceThaiBilateralSpacing(r.labelTh),
      replyTextTh: enforceThaiBilateralSpacing(r.replyTextTh),
      followupNpcTextTh: enforceThaiBilateralSpacing(r.followupNpcTextTh),
      createsMemorySummaryTh: r.createsMemorySummaryTh
        ? enforceThaiBilateralSpacing(r.createsMemorySummaryTh)
        : undefined,
    })),
  };

  const nextShown = [
    ...(synced.shownTemplateIds ?? []).filter((id) => id !== picked.tpl.id),
    picked.tpl.id,
  ].slice(-MAX_SHOWN_TEMPLATES);

  const nextMessages = [...synced.messages, newMessage].slice(-MAX_LOCKER_MESSAGES);

  return {
    ...player,
    lockerRoom: {
      ...synced,
      messages: nextMessages,
      shownTemplateIds: nextShown,
      unreadCount: (synced.unreadCount ?? 0) + 1,
      lastThreadContext: context,
      lastThreadSeasonWeek: seasonWeekKey,
    },
  };
}

export function replyToLockerRoomMessage(
  player: PlayerState,
  world: WorldState,
  messageId: string,
  replyId: string,
): { player: PlayerState; world: WorldState } {
  const locker = syncLockerRoomContacts(player, world);
  const msgIdx = locker.messages.findIndex((m) => m.id === messageId);
  if (msgIdx < 0) return { player: { ...player, lockerRoom: locker }, world };

  const targetMsg = locker.messages[msgIdx]!;
  if (targetMsg.selectedReplyId) {
    return { player: { ...player, lockerRoom: locker }, world };
  }

  const chosen = targetMsg.replyOptions?.find((r) => r.id === replyId);
  if (!chosen) return { player: { ...player, lockerRoom: locker }, world };

  // Update contact relationship & roleTag
  const updatedContacts = locker.contacts.map((c) => {
    if (c.id !== targetMsg.speakerId) return c;
    const nextRel = clampRel(c.relationship + chosen.relationshipDelta);
    const nextTag = resolveDynamicRoleTag(
      c.roleTag,
      nextRel,
      c.roleTag === 'position_rival',
      c.role,
    );
    return {
      ...c,
      relationship: nextRel,
      roleTag: nextTag,
      lastInteractedSeason: world.season,
      lastInteractedWeek: world.week,
    };
  });

  // Keep world.teammates relationship in sync
  const updatedTeammates = world.teammates.map((tm) => {
    if (tm.id !== targetMsg.speakerId) return tm;
    const nextRel = clampRel(tm.relationship + chosen.relationshipDelta);
    return {
      ...tm,
      relationship: nextRel,
      roleTag: resolveDynamicRoleTag(
        tm.roleTag ?? (tm.isRival ? 'position_rival' : 'teammate'),
        nextRel,
        tm.isRival,
        tm.role,
      ),
    };
  });

  const updatedMessages = locker.messages.map((m, i) =>
    i === msgIdx
      ? {
          ...m,
          selectedReplyId: chosen.id,
          playerReplyTextEn: chosen.replyTextEn,
          playerReplyTextTh: chosen.replyTextTh,
          followupTextEn: chosen.followupNpcTextEn,
          followupTextTh: chosen.followupNpcTextTh,
        }
      : m,
  );

  const curOffPitch = player.offPitch ?? {
    languageFluency: {},
    teammateChemistryBoost: 0,
    mediaSavvy: 0,
    activeSponsor: null,
    completedActivitiesThisWeek: [],
    ventureCycles: {},
  };

  let nextPlayer: PlayerState = {
    ...player,
    morale: clampStat(player.morale + chosen.moraleDelta, 5, 100),
    managerTrust: clampStat(
      player.managerTrust + (chosen.managerTrustDelta ?? 0),
      0,
      100,
    ),
    offPitch: {
      ...curOffPitch,
      teammateChemistryBoost: clampStat(
        curOffPitch.teammateChemistryBoost + chosen.chemistryDelta,
        -15,
        25,
      ),
    },
    lockerRoom: {
      ...locker,
      contacts: updatedContacts,
      messages: updatedMessages,
      unreadCount: Math.max(0, (locker.unreadCount ?? 1) - 1),
    },
  };

  if (chosen.createsMemorySummaryEn && chosen.createsMemorySummaryTh) {
    const clubName = world.clubs[player.contract.clubId]?.name ?? player.contract.clubId;
    nextPlayer = recordCareerMemory(nextPlayer, {
      kind: 'dressing_room_clash',
      season: world.season,
      week: world.week,
      clubId: player.contract.clubId,
      clubName,
      npcId: targetMsg.speakerId,
      npcName: targetMsg.speakerName,
      summaryEn: chosen.createsMemorySummaryEn,
      summaryTh: chosen.createsMemorySummaryTh,
      tone: chosen.relationshipDelta >= 0 ? 'bond' : 'rivalry',
      importance: 7,
    });
  }

  return {
    player: nextPlayer,
    world: {
      ...world,
      teammates: updatedTeammates,
    },
  };
}

export function markLockerRoomRead(player: PlayerState): PlayerState {
  if (!player.lockerRoom || player.lockerRoom.unreadCount === 0) return player;
  return {
    ...player,
    lockerRoom: {
      ...player.lockerRoom,
      unreadCount: 0,
    },
  };
}
