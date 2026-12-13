import { enforceThaiBilateralSpacing } from '../i18n';
import type {
  LifeEvent,
  LifeEventChoice,
  LifeEventDomain,
  LifeEventSceneBackdrop,
  PlayerState,
} from '../../engine/types';

export type FlagMemoryCallback = {
  flag: string;
  en: string;
  th: string;
};

const CHAIN_MEMORY_CALLBACKS: Record<string, FlagMemoryCallback[]> = {
  chain_rookie_mentor: [
    {
      flag: 'ch_rm_extra_shooting',
      en: 'Remembering how you stayed late tutoring the rookie striker weeks ago,',
      th: 'จากวันที่คุณอยู่ซ้อมจบสกอร์เพิ่มเติมให้ดาวยิงรุ่นน้องเมื่อหลายสัปดาห์ก่อน',
    },
    {
      flag: 'ch_rm_harsh_truth',
      en: 'Ever since you gave the rookie your blunt veteran critique weeks ago,',
      th: 'นับตั้งแต่วันที่คุณพูดความจริงอย่างตรงไปตรงมากับรุ่นน้องเมื่อหลายสัปดาห์ก่อน',
    },
  ],
  chain_captain_mutiny: [
    {
      flag: 'ch_cm_backed_coach',
      en: 'After you stood behind {managerName} during that tense dressing-room meeting,',
      th: 'หลังจากที่คุณออกตัวหนุนหลัง {managerName} ในการประชุมห้องแต่งตัววันนั้น',
    },
    {
      flag: 'ch_cm_mediated_peace',
      en: 'Following the honest locker-room truce you brokered weeks ago,',
      th: 'ผลพวงจากวงพูดคุยเปิดอกที่คุณช่วยไกล่เกลี่ยในห้องแต่งตัวครั้งก่อน',
    },
  ],
  chain_teammate_slump: [
    {
      flag: 'ch_ts_dinner_support',
      en: 'Since that quiet dinner when you lifted {bestFriendName} out of self-doubt,',
      th: 'นับจากคืนที่คุณชวน {bestFriendName} ออกไปทานข้าวและปลุกใจให้พ้นความลังเล',
    },
    {
      flag: 'ch_ts_film_grind',
      en: 'After those intense match-tape sessions you ran with {bestFriendName},',
      th: 'หลังจบคลาสเปิดเทปวิเคราะห์จังหวะกับ {bestFriendName} ในสัปดาห์ก่อน',
    },
  ],
  chain_derby_feud: [
    {
      flag: 'ch_df_ice_silence',
      en: 'Because you answered {rivalName} with icy silence in the tunnel last time,',
      th: 'เพราะคุณเลือกตอบโต้คำท้าทายของ {rivalName} ด้วยความนิ่งสงบในอุโมงค์วันนั้น',
    },
    {
      flag: 'ch_df_public_promise',
      en: 'With your fiery derby vow to {rivalName} still replaying across highlight reels,',
      th: 'คำประกาศท้าชนกับ {rivalName} ของคุณยังคงถูกเปิดวนซ้ำในรายการไฮไลต์',
    },
  ],
  chain_eternal_shadow: [
    {
      flag: 'ch_es_studied_rival',
      en: 'Armed with the tactical dossier you built on {eternalRivalName},',
      th: 'จากข้อมูลแท็กติกของ {eternalRivalName} ที่คุณนั่งจดวิเคราะห์ด้วยตัวเอง',
    },
    {
      flag: 'ch_es_focused_self',
      en: 'True to your vow to outgrow {eternalRivalName} through pure craft,',
      th: 'ตามคำมั่นที่คุณตั้งใจพัฒนาฝีเท้าตัวเองให้เหนือกว่า {eternalRivalName}',
    },
  ],
  chain_ref_grudge: [
    {
      flag: 'ch_rg_calm_apology',
      en: 'Since you shook the referee’s hand with calm professionalism last month,',
      th: 'นับจากวันที่คุณจับมือขอโทษผู้ตัดสินอย่างสุภาพบุรุษเมื่อเดือนก่อน',
    },
    {
      flag: 'ch_rg_heated_protest',
      en: 'Following your fiery touchline argument with the refereeing crew,',
      th: 'สืบเนื่องจากเหตุการณ์ที่คุณโต้เถียงผู้ตัดสินอย่างดุเดือดข้างสนาม',
    },
  ],
  chain_viral_podcast: [
    {
      flag: 'ch_vp_candid_story',
      en: 'Your candid grassroots story from the studio sofa drew millions of views, and now',
      th: 'เรื่องเล่าจากใจบนโซฟารายการพอดแคสต์ของคุณมียอดวิวทะลุล้าน และตอนนี้',
    },
    {
      flag: 'ch_vp_tactical_clip',
      en: 'Your sharp tactical breakdown clip made pundits rethink your football IQ, so',
      th: 'คลิปวิเคราะห์แท็กติกสุดเฉียบของคุณทำให้กูรูทั้งประเทศทึ่ง และตอนนี้',
    },
  ],
  chain_documentary_crew: [
    {
      flag: 'ch_dc_full_access',
      en: 'With cameras rolling inside your daily prep since you granted behind-the-scenes access,',
      th: 'หลังทีมสารคดีตามติดชีวิตเบื้องหลังการซ้อมของคุณมาตลอดหลายสัปดาห์',
    },
    {
      flag: 'ch_dc_pitch_only',
      en: 'Keeping the film crew strictly at arm’s length on the training grass,',
      th: 'หลังคุณขีดเส้นให้ทีมถ่ายทำอยู่เฉพาะริมสนามซ้อมเพื่อรักษาสมาธิ',
    },
  ],
  chain_signature_brand: [
    {
      flag: 'ch_sb_artisan_design',
      en: 'Using the heritage colorway you sketched with {sponsorName} designers,',
      th: 'จากลวดลายรองเท้ารุ่นซิกเนเจอร์ที่คุณร่วมออกแบบกับทีม {sponsorName}',
    },
    {
      flag: 'ch_sb_speed_edition',
      en: 'Following your push for ultra-light carbon plates on the {sponsorName} prototype,',
      th: 'จากการที่คุณยืนกรานให้ {sponsorName} ปรับพื้นรองเท้ารุ่นต้นแบบให้เบาที่สุด',
    },
  ],
  chain_shady_crypto: [
    {
      flag: 'ch_sc_vetted_lawyer',
      en: 'Because you forced club lawyers to audit the fintech pitch first,',
      th: 'โชคดีที่คุณให้ฝ่ายกฎหมายสโมสรตรวจสอบสัญญาบริษัทฟินเทคอย่างละเอียดก่อน',
    },
    {
      flag: 'ch_sc_rushed_bonus',
      en: 'After you cashed the early promotional retainer from that flashy tech startup,',
      th: 'หลังจากที่คุณรับเงินมัดจำโปรโมตล่วงหน้าจากบริษัทสตาร์ทอัปสายเทคเจ้าดัง',
    },
  ],
  chain_boardroom_coup: [
    {
      flag: 'ch_bc_backed_academy',
      en: 'Remembering your public defense of {clubName}’s youth philosophy,',
      th: 'หลังจากที่คุณออกมาปกป้องแนวทางปั้นเยาวชนของ {clubName} อย่างชัดเจน',
    },
    {
      flag: 'ch_bc_neutral_pro',
      en: 'Because you stayed strictly professional during the boardroom power struggle,',
      th: 'เพราะคุณวางตัวเป็นมืออาชีพไม่เลือกข้างระหว่างศึกชิงอำนาจในบอร์ดบริหาร',
    },
  ],
  chain_tactical_reinvention: [
    {
      flag: 'ch_tr_embraced_role',
      en: 'After weeks of relearning half-space angles for {managerName}’s new system,',
      th: 'หลังคุณทุ่มซ้อมเรียนรู้การยืนตำแหน่งใหม่ในระบบของ {managerName} มาหลายสัปดาห์',
    },
    {
      flag: 'ch_tr_counter_proposal',
      en: 'Building on the tactical tweak you suggested to {managerName}’s assistant,',
      th: 'ต่อยอดจากไอเดียแท็กติกที่คุณเสนอแนะผู้ช่วยโค้ชของ {managerName} ไว้ก่อนหน้า',
    },
  ],
  chain_childhood_pitch: [
    {
      flag: 'ch_cp_funded_repair',
      en: 'After your wire transfer saved the floodlights at your old neighborhood pitch,',
      th: 'หลังเงินสนับสนุนของคุณช่วยต่ออายุไฟสนามฟุตบอลเก่าสมัยเด็กไว้ได้สำเร็จ',
    },
    {
      flag: 'ch_cp_legal_petition',
      en: 'Since you rallied former academy friends to petition the {nationName} city council,',
      th: 'นับจากวันที่คุณระดมเพื่อนร่วมรุ่นยื่นหนังสือคัดค้านต่อเทศบาลบ้านเกิดใน {nationName}',
    },
  ],
  chain_family_crossroads: [
    {
      flag: 'ch_fc_flew_home',
      en: 'Still carrying the warmth of your family reunion trip back home,',
      th: 'ความอบอุ่นจากทริปที่คุณบินกลับไปเยี่ยมครอบครัวเมื่อเดือนก่อนยังคงติดอยู่ในใจ',
    },
    {
      flag: 'ch_fc_hosted_here',
      en: 'Since your family arrived to experience matchday hospitality at {clubName},',
      th: 'นับจากวันที่คุณเชิญครอบครัวมาพักอยู่ใกล้สนามซ้อมของ {clubName}',
    },
  ],
  chain_knee_scare: [
    {
      flag: 'ch_ks_patient_rehab',
      en: 'Honoring the slow, disciplined isometric program you committed to,',
      th: 'จากความอดทนทำกายภาพบำบัดตามโปรแกรมอย่างมีวินัยมาตลอดหลายสัปดาห์',
    },
    {
      flag: 'ch_ks_double_sessions',
      en: 'Having pushed through extra pool and bike rehab sessions against the clock,',
      th: 'หลังจากที่คุณกัดฟันเข้าโปรแกรมปั่นจักรยานและวารีบำบัดแบบสองเท่าเพื่อเร่งคืนสนาม',
    },
  ],
  chain_physio_trust: [
    {
      flag: 'ch_pt_club_physio',
      en: 'Following the conservative sports-science plan mapped out by {clubName} doctors,',
      th: 'ตามแผนฟื้นฟูระยะยาวที่ทีมแพทย์ประจำสโมสร {clubName} วางไว้ให้',
    },
    {
      flag: 'ch_pt_private_guru',
      en: 'Since visiting the renowned private biomechanics specialist outside the club,',
      th: 'หลังคุณเดินทางไปปรับสมดุลร่างกายกับผู้เชี่ยวชาญชีวกลศาสตร์ชื่อดังนอกสโมสร',
    },
  ],
  chain_national_callup: [
    {
      flag: 'ch_nc_studied_tape',
      en: 'Bringing the national-team playbook notes you memorized to camp,',
      th: 'จากคู่มือแท็กติกทีมชาติ {nationName} ที่คุณท่องจำขึ้นใจตั้งแต่ก่อนเข้าแคมป์',
    },
    {
      flag: 'ch_nc_mentor_advice',
      en: 'Guided by the advice from veteran {nationName} internationals,',
      th: 'ด้วยคำแนะนำล้ำค่าจากรุ่นพี่ตำนานทีมชาติ {nationName} ที่คุณไปขอคำปรึกษาไว้',
    },
  ],
  chain_manager_dynasty: [
    {
      flag: 'ch_md_academy_blueprint',
      en: 'Building on the youth-first dressing room blueprint you unveiled to the board,',
      th: 'ต่อยอดจากแผนแม่บทปั้นดาวรุ่งขึ้นชุดใหญ่ที่คุณเสนอต่อบอร์ดบริหาร {clubName}',
    },
    {
      flag: 'ch_md_win_now_transfers',
      en: 'Backed by the veteran spine you demanded for immediate trophy contention,',
      th: 'จากโครงสร้างแกนหลักสายประสบการณ์ที่คุณเลือกสร้างเพื่อล่าแชมป์ทันที',
    },
  ],
};

export function resolveChainMemoryCallback(
  chainId: string | undefined,
  flags: Record<string, boolean | number | string> | undefined,
): { en: string; th: string } {
  if (!chainId || !flags) {
    return {
      en: 'Building on how you handled the earlier chapter,',
      th: 'สืบเนื่องจากการตัดสินใจของคุณในเหตุการณ์ก่อนหน้านี้',
    };
  }
  const candidates = CHAIN_MEMORY_CALLBACKS[chainId];
  if (candidates) {
    for (const entry of candidates) {
      if (flags[entry.flag]) {
        return { en: entry.en, th: entry.th };
      }
    }
  }
  return {
    en: 'Building on how you handled the earlier chapter,',
    th: 'สืบเนื่องจากการตัดสินใจของคุณในเหตุการณ์ก่อนหน้านี้',
  };
}

export function inferEventDomain(evt: Pick<LifeEvent, 'id' | 'category' | 'domain'>): LifeEventDomain {
  if (evt.domain) return evt.domain;
  if (evt.category === 'locker_room') return 'locker_room';
  if (evt.category === 'rivalry') return 'rivals_derbies';
  if (evt.category === 'media') return 'media_buzz';
  if (evt.category === 'sponsorship' || evt.category === 'temptation') return 'sponsors_finances';
  if (evt.category === 'tactics' || evt.category === 'boardroom') return 'manager_boardroom';
  if (evt.category === 'family' || evt.category === 'romance' || evt.category === 'charity') {
    return 'family_personal';
  }
  if (evt.category === 'rehab') return 'injury_rehab';
  if (evt.category === 'international' || evt.category === 'manager_era') return 'international_manager';
  if (evt.category === 'form') return 'rivals_derbies';
  return 'locker_room';
}

export function inferEventBackdrop(
  evt: Pick<LifeEvent, 'id' | 'category' | 'domain' | 'sceneBackdrop' | 'icon'>,
): LifeEventSceneBackdrop {
  if (evt.sceneBackdrop) return evt.sceneBackdrop;
  const domain = inferEventDomain(evt);
  switch (domain) {
    case 'locker_room':
      return 'locker_room';
    case 'rivals_derbies':
      return evt.icon === 'boot' || evt.icon === 'target' ? 'training_pitch' : 'stadium_tunnel';
    case 'media_buzz':
      return 'press_media';
    case 'sponsors_finances':
      return 'boardroom_office';
    case 'manager_boardroom':
      return evt.category === 'boardroom' || evt.icon === 'briefcase'
        ? 'boardroom_office'
        : 'training_pitch';
    case 'family_personal':
      return 'hometown_night';
    case 'injury_rehab':
      return 'medical_rehab';
    case 'international_manager':
      return evt.category === 'manager_era' ? 'boardroom_office' : 'international_stage';
    default:
      return 'training_pitch';
  }
}

export function makeEvent(
  event: LifeEvent,
): LifeEvent {
  const domain = inferEventDomain(event);
  const sceneBackdrop = inferEventBackdrop({ ...event, domain });
  const sanitizedChoices: LifeEventChoice[] = event.choices.map((c) => ({
    ...c,
    labelTh: enforceThaiBilateralSpacing(c.labelTh),
    resultTh: enforceThaiBilateralSpacing(c.resultTh),
    stanceTh: c.stanceTh ? enforceThaiBilateralSpacing(c.stanceTh) : undefined,
    criticalTh: c.criticalTh ? enforceThaiBilateralSpacing(c.criticalTh) : undefined,
    backfireTh: c.backfireTh ? enforceThaiBilateralSpacing(c.backfireTh) : undefined,
  }));

  return {
    ...event,
    domain,
    sceneBackdrop,
    titleTh: enforceThaiBilateralSpacing(event.titleTh),
    bodyTh: enforceThaiBilateralSpacing(event.bodyTh),
    choices: sanitizedChoices,
  };
}

export function getStoryPlayerSafe(player: PlayerState): PlayerState {
  return player;
}
