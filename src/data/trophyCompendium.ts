import { enforceThaiBilateralSpacing } from './i18n';
import type {
  Club,
  CompetitionType,
  ContinentId,
  League,
  PixelTrophyDesign,
  TrophyCompendiumCategory,
  TrophyCompendiumEntry,
} from '../engine/types';

const entry = (raw: TrophyCompendiumEntry): TrophyCompendiumEntry => ({
  ...raw,
  nameTh: enforceThaiBilateralSpacing(raw.nameTh),
  formatTh: enforceThaiBilateralSpacing(raw.formatTh),
  designDescTh: enforceThaiBilateralSpacing(raw.designDescTh),
});

export const TROPHY_CATEGORY_LABELS: Record<
  TrophyCompendiumCategory | 'all',
  { en: string; th: string }
> = {
  all: { en: 'All Trophies', th: enforceThaiBilateralSpacing('ถ้วยรางวัลทั้งหมด') },
  england: { en: 'England', th: enforceThaiBilateralSpacing('อังกฤษ') },
  europe_domestic: { en: 'Europe Leagues & Cups', th: enforceThaiBilateralSpacing('ลีกและถ้วยยุโรป') },
  asia_thailand: { en: 'Thailand & Asia', th: enforceThaiBilateralSpacing('ไทยและเอเชีย') },
  americas_africa: { en: 'Americas & Africa', th: enforceThaiBilateralSpacing('อเมริกาและแอฟริกา') },
  continental: { en: 'Continental Club', th: enforceThaiBilateralSpacing('ชิงแชมป์สโมสรทวีป') },
  world_nations: { en: 'World & National', th: enforceThaiBilateralSpacing('ฟุตบอลโลกและทีมชาติ') },
  awards: { en: 'Individual Honours', th: enforceThaiBilateralSpacing('รางวัลส่วนบุคคล') },
};

export const TROPHY_COMPENDIUM: TrophyCompendiumEntry[] = [
  // === A. ENGLAND COMPETITIONS & TROPHIES ===
  entry({
    id: 'tr_eng_t1',
    category: 'england',
    competitionType: 'league',
    nationId: 'eng',
    continent: 'europe',
    leagueId: 'lg_eng_t1',
    nameEn: 'English Premier Division Crown',
    nameTh: 'แชมป์ดิวิชันสูงสุดอังกฤษ',
    formatEn: '20 clubs, 38 matches double round-robin; top 4 qualify for European Champions Cup, 5th for European Silver Cup, bottom 3 relegated.',
    formatTh: '20 สโมสร แข่งเหย้า-เยือน 38 นัด อันดับ 1-4 ลุยถ้วยยุโรปใบใหญ่ อันดับ 5 ลุยถ้วยยุโรปใบกลาง และ 3 ทีมบ๊วยตกชั้น',
    designDescEn: 'Golden crowned two-handled cup with royal blue and gold ribbons on lion base.',
    designDescTh: 'ถ้วยทองคำสองหูประดับมงกุฎและริบบิ้นน้ำเงินทองบนฐานสิงโต',
    design: 'crowned_gold_cup',
    tierWeight: 95,
    primaryColor: '#facc15',
    secondaryColor: '#1d4ed8',
    ribbonColor: '#2563eb',
  }),
  entry({
    id: 'tr_eng_t2',
    category: 'england',
    competitionType: 'league',
    nationId: 'eng',
    continent: 'europe',
    leagueId: 'lg_eng_t2',
    nameEn: 'English Championship Amphora',
    nameTh: 'ถ้วยดิวิชัน 2 อังกฤษ',
    formatEn: '24 clubs; top 2 automatic promotion plus playoff winner promoted; bottom 3 relegated.',
    formatTh: '24 สโมสร อันดับ 1-2 เลื่อนชั้นอัตโนมัติพร้อมทีมชนะเพลย์ออฟ และ 3 ทีมสุดท้ายตกชั้น',
    designDescEn: 'Tall silver-and-gold amphora cup anchored on a deep emerald plinth.',
    designDescTh: 'ถ้วยแอมฟอราทรงสูงสีเงินสลับทองตั้งบนฐานมรกต',
    design: 'silver_gold_amphora',
    tierWeight: 72,
    primaryColor: '#e2e8f0',
    secondaryColor: '#f59e0b',
    ribbonColor: '#10b981',
  }),
  entry({
    id: 'tr_eng_t3',
    category: 'england',
    competitionType: 'league',
    nationId: 'eng',
    continent: 'europe',
    leagueId: 'lg_eng_t3',
    nameEn: 'English Third Division Shield Cup',
    nameTh: 'ถ้วยดิวิชัน 3 อังกฤษ',
    formatEn: '24 clubs competing for promotion spots to the Second Division.',
    formatTh: '24 สโมสรชิงตั๋วเลื่อนชั้นสู่ดิวิชัน 2 อังกฤษ',
    designDescEn: 'Classic silver fluted trophy cup mounted on a dark oak pedestal.',
    designDescTh: 'ถ้วยเงินทรงร่องคลาสสิกบนแท่นไม้โอ๊กสีเข้ม',
    design: 'fluted_silver_cup',
    tierWeight: 58,
    primaryColor: '#cbd5e1',
    secondaryColor: '#78350f',
    ribbonColor: '#94a3b8',
  }),
  entry({
    id: 'tr_eng_fa_cup',
    category: 'england',
    competitionType: 'domestic_cup',
    nationId: 'eng',
    continent: 'europe',
    nameEn: 'English Heritage Challenge Cup',
    nameTh: 'ฟุตบอลถ้วยเอฟเอ อังกฤษ',
    formatEn: 'All English divisions plus academies in single-elimination knockout culminating at the National Capital Final; winner qualifies for European Silver Cup.',
    formatTh: 'น็อกเอาต์รวมทุกระดับในอังกฤษจนถึงรอบชิงที่เมืองหลวง แชมป์ได้สิทธิ์ลุยถ้วยยุโรปใบกลาง',
    designDescEn: 'Ornate silver two-handled urn cup adorned with red-and-white ribbons.',
    designDescTh: 'โกศเงินสองหูแกะสลักประดับริบบิ้นสีแดงขาวอันเก่าแก่',
    design: 'ornate_urn',
    tierWeight: 88,
    primaryColor: '#f8fafc',
    secondaryColor: '#dc2626',
    ribbonColor: '#ef4444',
  }),
  entry({
    id: 'tr_eng_league_cup',
    category: 'england',
    competitionType: 'league_cup',
    nationId: 'eng',
    continent: 'europe',
    nameEn: 'English League Challenge Cup',
    nameTh: 'ลีกคัพ อังกฤษ',
    formatEn: 'Knockout cup contested across English professional divisions.',
    formatTh: 'ฟุตบอลถ้วยน็อกเอาต์ของสโมสรอาชีพอังกฤษ',
    designDescEn: 'Sleek three-handled silver chalice cup tied with royal blue ribbons.',
    designDescTh: 'ถ้วยเงินสามหูดีไซน์เพรียวผูกริบบิ้นสีน้ำเงินราชวงศ์',
    design: 'three_handled_chalice',
    tierWeight: 78,
    primaryColor: '#e2e8f0',
    secondaryColor: '#1e40af',
    ribbonColor: '#3b82f6',
  }),
  entry({
    id: 'tr_eng_super_cup',
    category: 'england',
    competitionType: 'super_cup',
    nationId: 'eng',
    continent: 'europe',
    nameEn: 'English Charity Community Shield',
    nameTh: 'คอมมูนิตี้ ชิลด์ อังกฤษ',
    formatEn: 'Single curtain-raiser super match between Premier Division champions and Heritage Challenge Cup holders.',
    formatTh: 'ศึกเปิดฤดูกาลนัดเดียวระหว่างแชมป์ดิวิชันสูงสุดกับแชมป์เอฟเอ อังกฤษ',
    designDescEn: 'Engraved silver-and-gold circular ceremonial shield.',
    designDescTh: 'โล่เกียรติยศทรงกลมสลักลวดลายสีเงินและทองคำ',
    design: 'engraved_shield',
    tierWeight: 76,
    primaryColor: '#facc15',
    secondaryColor: '#cbd5e1',
    ribbonColor: '#dc2626',
  }),

  // === B. SPAIN, ITALY, GERMANY, FRANCE & EUROPEAN DOMESTIC ===
  entry({
    id: 'tr_esp_t1',
    category: 'europe_domestic',
    competitionType: 'league',
    nationId: 'esp',
    continent: 'europe',
    leagueId: 'lg_esp_t1',
    nameEn: 'Spanish First Division Crown',
    nameTh: 'ถ้วยแชมป์ลีกสูงสุดสเปน',
    formatEn: 'Top-flight Spanish division double round-robin title & Second Division promotion battle.',
    formatTh: 'ลีกสูงสุดสเปนระบบเหย้า-เยือนพร้อมระบบเลื่อนชั้นจากดิวิชัน 2 สเปน',
    designDescEn: 'Classic Spanish silver-gilt laurel cup with crimson-and-gold ribbons.',
    designDescTh: 'ถ้วยเงินชุบทองประดับช่อมะกอกและริบบิ้นแดงทองสไตล์สเปน',
    design: 'laurel_gilt_cup',
    tierWeight: 94,
    primaryColor: '#facc15',
    secondaryColor: '#b91c1c',
    ribbonColor: '#ef4444',
  }),
  entry({
    id: 'tr_esp_cup',
    category: 'europe_domestic',
    competitionType: 'domestic_cup',
    nationId: 'esp',
    continent: 'europe',
    nameEn: "Spanish Royal King's Cup & Super Cup",
    nameTh: 'ฟุตบอลถ้วยสเปนและซูเปอร์คัพสเปน',
    formatEn: 'Spanish national knockout trophy and mid-season/curtain-raiser Spanish Super Cup.',
    formatTh: 'ศึกน็อกเอาต์ถ้วยพระราชทานสเปนและศึกซูเปอร์คัพสเปน',
    designDescEn: 'Ornate twin-handled royal silver goblet topped with a golden crown finial.',
    designDescTh: 'จอกเงินสองหูทรงกษัตริย์ประดับยอดมงกุฎทองคำ',
    design: 'royal_goblet',
    tierWeight: 86,
    primaryColor: '#f8fafc',
    secondaryColor: '#eab308',
    ribbonColor: '#dc2626',
  }),
  entry({
    id: 'tr_ita_t1',
    category: 'europe_domestic',
    competitionType: 'league',
    nationId: 'ita',
    continent: 'europe',
    leagueId: 'lg_ita_t1',
    nameEn: 'Italian First Division Scudetto Cup',
    nameTh: 'ถ้วยสคูเด็ตโต ลีกสูงสุดอิตาลี',
    formatEn: 'Top Italian division championship accompanied by Second Division promotion cup.',
    formatTh: 'แชมป์ลีกสูงสุดอิตาลีพร้อมตราธงไตรรงค์สคูเด็ตโต',
    designDescEn: 'Golden spiral-winged cup on azure-and-gold base paired with tricolor badge.',
    designDescTh: 'ถ้วยทองปีกเกลียวบนฐานน้ำเงินทองพร้อมโล่ไตรรงค์สคูเด็ตโต',
    design: 'scudetto_wings',
    tierWeight: 93,
    primaryColor: '#fbbf24',
    secondaryColor: '#0284c7',
    ribbonColor: '#16a34a',
  }),
  entry({
    id: 'tr_ita_cup',
    category: 'europe_domestic',
    competitionType: 'domestic_cup',
    nationId: 'ita',
    continent: 'europe',
    nameEn: 'Italian National Cup & Super Cup',
    nameTh: 'ฟุตบอลถ้วยอิตาลีและซูเปอร์คัพอิตาลี',
    formatEn: 'Italian national knockout tournament and Super Cup showdown.',
    formatTh: 'ฟุตบอลถ้วยน็อกเอาต์แห่งอิตาลีและศึกซูเปอร์คัพอิตาลี',
    designDescEn: 'Classical gold amphora trophy draped with green-white-red tricolor ribbons.',
    designDescTh: 'แอมฟอราทองคำคลาสสิกประดับริบบิ้นเขียวขาวแดง',
    design: 'gold_amphora',
    tierWeight: 85,
    primaryColor: '#facc15',
    secondaryColor: '#16a34a',
    ribbonColor: '#dc2626',
  }),
  entry({
    id: 'tr_ger_t1',
    category: 'europe_domestic',
    competitionType: 'league',
    nationId: 'ger',
    continent: 'europe',
    leagueId: 'lg_ger_t1',
    nameEn: 'German Championship Meisterschale',
    nameTh: 'ถาดแชมป์ลีกสูงสุดเยอรมนี',
    formatEn: 'German top-flight & Second Division shield competition.',
    formatTh: 'ถาดเงินชิงแชมป์ลีกสูงสุดเยอรมนีและดิวิชัน 2 เยอรมนี',
    designDescEn: 'Iconic wide silver championship platter inlaid with emerald and gold stones.',
    designDescTh: 'ถาดแชมป์สีเงินขนาดใหญ่ฝังอัญมณีสีมรกตและทอง',
    design: 'meisterschale_platter',
    tierWeight: 93,
    primaryColor: '#e2e8f0',
    secondaryColor: '#10b981',
    ribbonColor: '#facc15',
  }),
  entry({
    id: 'tr_ger_cup',
    category: 'europe_domestic',
    competitionType: 'domestic_cup',
    nationId: 'ger',
    continent: 'europe',
    nameEn: 'German National Pokal & Super Cup',
    nameTh: 'ฟุตบอลถ้วยเยอรมนีและซูเปอร์คัพเยอรมนี',
    formatEn: 'German national knockout cup culminating in the capital final plus German Super Cup.',
    formatTh: 'ฟุตบอลถ้วยน็อกเอาต์เยอรมนีและศึกซูเปอร์คัพเยอรมนี',
    designDescEn: 'Hammered gold chalice inlaid with deep green malachite accents.',
    designDescTh: 'จอกทองคำสลักลายฝังหินมาลาไคต์สีเขียวมรกต',
    design: 'pokal_chalice',
    tierWeight: 85,
    primaryColor: '#facc15',
    secondaryColor: '#15803d',
    ribbonColor: '#111827',
  }),
  entry({
    id: 'tr_fra_t1',
    category: 'europe_domestic',
    competitionType: 'league',
    nationId: 'fra',
    continent: 'europe',
    leagueId: 'lg_fra_t1',
    nameEn: 'French First Division Hexagone Trophy',
    nameTh: 'ถ้วยหกเหลี่ยมลีกสูงสุดฝรั่งเศส',
    formatEn: 'French top-flight and Second Division league title competition.',
    formatTh: 'แชมป์ลีกสูงสุดฝรั่งเศสและถ้วยดิวิชัน 2 ฝรั่งเศส',
    designDescEn: 'Modern sculpted gold-and-silver hexagonal ring trophy.',
    designDescTh: 'ถ้วยทรงวงแหวนหกเหลี่ยมสีเงินและทองสไตล์โมเดิร์น',
    design: 'hexagone_ring',
    tierWeight: 90,
    primaryColor: '#facc15',
    secondaryColor: '#cbd5e1',
    ribbonColor: '#2563eb',
  }),
  entry({
    id: 'tr_fra_cup',
    category: 'europe_domestic',
    competitionType: 'domestic_cup',
    nationId: 'fra',
    continent: 'europe',
    nameEn: 'French National Coupe & Champions Trophy',
    nameTh: 'ฟุตบอลถ้วยฝรั่งเศสและซูเปอร์คัพฝรั่งเศส',
    formatEn: 'Open French knockout cup plus annual Champions Trophy curtain-raiser.',
    formatTh: 'ฟุตบอลถ้วยฝรั่งเศสและศึกแชมเปียนส์ซูเปอร์คัพฝรั่งเศส',
    designDescEn: 'Classic tall silver pitcher trophy with blue-white-red tricolor ribbons.',
    designDescTh: 'เหยือกเงินทรงสูงประดับริบบิ้นไตรรงค์น้ำเงินขาวแดง',
    design: 'silver_pitcher',
    tierWeight: 83,
    primaryColor: '#f8fafc',
    secondaryColor: '#2563eb',
    ribbonColor: '#ef4444',
  }),
  entry({
    id: 'tr_eur_other_t1',
    category: 'europe_domestic',
    competitionType: 'league',
    continent: 'europe',
    nameEn: 'European Regional Premierships & Cups',
    nameTh: 'แชมป์ลีกและถ้วยโปรตุเกส ดัตช์ เบลเยียม สกอตแลนด์ ตุรกี',
    formatEn: 'Top divisions and national knockout cups in Portugal, Netherlands, Belgium, Scotland, Turkey, Switzerland, Austria, Norway, and Iceland.',
    formatTh: 'ลีกสูงสุดและถ้วยน็อกเอาต์ของโปรตุเกส เนเธอร์แลนด์ เบลเยียม สกอตแลนด์ ตุรกี สวิตเซอร์แลนด์ ออสเตรีย นอร์เวย์ และไอซ์แลนด์',
    designDescEn: 'Distinct silver-and-gold regional crest cup honoring European national leagues.',
    designDescTh: 'ถ้วยเกียรติยศเงินสลับทองประจำลีกชั้นนำทั่วยุโรป',
    design: 'fluted_silver_cup',
    tierWeight: 82,
    primaryColor: '#eab308',
    secondaryColor: '#94a3b8',
    ribbonColor: '#0284c7',
  }),

  // === C. THAILAND & ASIAN COMPETITIONS ===
  entry({
    id: 'tr_tha_t1',
    category: 'asia_thailand',
    competitionType: 'league',
    nationId: 'tha',
    continent: 'asia',
    leagueId: 'lg_tha_t1',
    nameEn: 'Thai Top Division Royal Trophy',
    nameTh: 'ถ้วยพระราชทาน ไทยลีก 1',
    formatEn: '16 clubs, 30 matches double round-robin; champion enters Asian Champions Cup Elite, bottom 3 relegated.',
    formatTh: '16 สโมสร แข่งเหย้า-เยือน 30 นัด แชมป์ลุยถ้วยเอเชียใบใหญ่ และ 3 ทีมสุดท้ายตกชั้น',
    designDescEn: 'Ornate Thai-inspired golden lotus-spire trophy with red-white-blue tricolor ribbons.',
    designDescTh: 'ถ้วยทองคำลวดลายบัวไทยทรงชฎาประดับริบบิ้นไตรรงค์แดงขาวน้ำเงิน',
    design: 'lotus_gold_spire',
    tierWeight: 84,
    primaryColor: '#facc15',
    secondaryColor: '#1d4ed8',
    ribbonColor: '#dc2626',
  }),
  entry({
    id: 'tr_tha_t2',
    category: 'asia_thailand',
    competitionType: 'league',
    nationId: 'tha',
    continent: 'asia',
    leagueId: 'lg_tha_t2',
    nameEn: 'Thai Division 2 Championship Cup',
    nameTh: 'ถ้วยแชมป์ ไทยลีก 2',
    formatEn: '18 clubs battling for top 2 plus playoff promotion to the Thai Top Division.',
    formatTh: '18 สโมสรชิงโควตาเลื่อนชั้น 2 อันดับแรกและเพลย์ออฟสู่ไทยลีก 1',
    designDescEn: 'Gleaming silver Thai-motif cup mounted on a carved teakwood base.',
    designDescTh: 'ถ้วยเงินสลักลายไทยตั้งบนฐานไม้สักแกะสลัก',
    design: 'teak_silver_cup',
    tierWeight: 62,
    primaryColor: '#e2e8f0',
    secondaryColor: '#92400e',
    ribbonColor: '#1e3a8a',
  }),
  entry({
    id: 'tr_tha_cups',
    category: 'asia_thailand',
    competitionType: 'domestic_cup',
    nationId: 'tha',
    continent: 'asia',
    nameEn: 'Thai National FA Cup & Siam League Cup',
    nameTh: 'ไทย เอฟเอ คัพ และ ไทย ลีก คัพ',
    formatEn: 'Thailand premier knockout cup and secondary domestic league cup across divisions.',
    formatTh: 'ศึกฟุตบอลถ้วยน็อกเอาต์อันดับหนึ่งของไทยและลีกคัพสยาม',
    designDescEn: 'Ceremonial gold and silver Thai knockout cups with royal blue and gold ribbons.',
    designDescTh: 'ถ้วยทองคำและถ้วยเงินทรงไทยประดับริบบิ้นน้ำเงินทอง',
    design: 'crowned_gold_cup',
    tierWeight: 79,
    primaryColor: '#fbbf24',
    secondaryColor: '#f8fafc',
    ribbonColor: '#1d4ed8',
  }),
  entry({
    id: 'tr_tha_super_cup',
    category: 'asia_thailand',
    competitionType: 'super_cup',
    nationId: 'tha',
    continent: 'asia',
    nameEn: 'Thai Champions Super Cup',
    nameTh: 'ไทยแลนด์ แชมเปียนส์ คัพ',
    formatEn: 'Season-opening clash between Thai Top Division champions and Thai National FA Cup winners.',
    formatTh: 'ศึกเปิดสนามระหว่างแชมป์ไทยลีก 1 พบแชมป์ไทย เอฟเอ คัพ',
    designDescEn: 'Gold-plated Thai ceremonial shield and miniature spire chalice.',
    designDescTh: 'โล่ทองคำเกียรติยศและถ้วยยอดแหลมเปิดฤดูกาลของไทย',
    design: 'engraved_shield',
    tierWeight: 74,
    primaryColor: '#facc15',
    secondaryColor: '#1e40af',
    ribbonColor: '#ef4444',
  }),
  entry({
    id: 'tr_jpn_all',
    category: 'asia_thailand',
    competitionType: 'league',
    nationId: 'jpn',
    continent: 'asia',
    leagueId: 'lg_jpn_t1',
    nameEn: "Japanese J1 Shield, J2 Cup & Emperor's Heritage Cup",
    nameTh: 'เจลีก 1 ญี่ปุ่น เจลีก 2 และฟุตบอลถ้วยจักรพรรดิ',
    formatEn: 'Japanese top-flight, second tier promotion race, and historic nationwide knockout cup.',
    formatTh: 'ลีกสูงสุดญี่ปุ่น ดิวิชัน 2 และฟุตบอลถ้วยจักรพรรดิอันเก่าแก่',
    designDescEn: 'Silver championship platter paired with golden samurai-crest cup.',
    designDescTh: 'ถาดเงินแชมป์เจลีกและถ้วยทองตรานักรบซามูไร',
    design: 'meisterschale_platter',
    tierWeight: 84,
    primaryColor: '#e2e8f0',
    secondaryColor: '#facc15',
    ribbonColor: '#dc2626',
  }),
  entry({
    id: 'tr_kor_all',
    category: 'asia_thailand',
    competitionType: 'league',
    nationId: 'kor',
    continent: 'asia',
    leagueId: 'lg_kor_t1',
    nameEn: 'Korean K1 Trophy, K2 Cup & Korean National Cup',
    nameTh: 'เคลีก 1 เกาหลีใต้ เคลีก 2 และฟุตบอลถ้วยเกาหลีใต้',
    formatEn: 'Korean first and second professional tiers plus domestic knockout cup.',
    formatTh: 'ลีกอาชีพเกาหลีใต้ระดับ 1-2 และฟุตบอลถ้วยน็อกเอาต์แห่งเกาหลีใต้',
    designDescEn: 'Winged silver-and-gold cup adorned with blue-and-red taeguk ribbons.',
    designDescTh: 'ถ้วยเงินสลับทองมีปีกประดับริบบิ้นน้ำเงินแดง',
    design: 'taeguk_winged_cup',
    tierWeight: 82,
    primaryColor: '#e2e8f0',
    secondaryColor: '#facc15',
    ribbonColor: '#2563eb',
  }),
  entry({
    id: 'tr_ksa_aus_all',
    category: 'asia_thailand',
    competitionType: 'league',
    nationId: 'ksa',
    continent: 'asia',
    leagueId: 'lg_ksa_t1',
    nameEn: "Arabian Pro Trophy, King's Cup & Australian Championship Platter",
    nameTh: 'ลีกสูงสุดซาอุดีอาระเบีย ถ้วยกษัตริย์ และเอลีก ออสเตรเลีย',
    formatEn: 'Arabian top tier & cup competitions alongside the Australian A-Division Championship Platter.',
    formatTh: 'ลีกสูงสุดซาอุดีอาระเบีย ฟุตบอลถ้วยซาอุ และถาดแชมป์วงแหวนเอลีกออสเตรเลีย',
    designDescEn: 'Tall gold crescent-spire cup and engraved silver championship ring platter.',
    designDescTh: 'ถ้วยทองคำยอดเสี้ยวพระจันทร์และถาดเงินวงแหวนแชมเปียนชิพ',
    design: 'platter_ring',
    tierWeight: 81,
    primaryColor: '#facc15',
    secondaryColor: '#cbd5e1',
    ribbonColor: '#16a34a',
  }),

  // === D. SOUTH AMERICA, NORTH AMERICA & AFRICA ===
  entry({
    id: 'tr_bra_all',
    category: 'americas_africa',
    competitionType: 'league',
    nationId: 'bra',
    continent: 'south_america',
    leagueId: 'lg_bra_t1',
    nameEn: 'Brazilian First Division, Second Division & Copa do Brasil',
    nameTh: 'ลีกสูงสุดบราซิล ดิวิชัน 2 และโคปา โด บราซิล',
    formatEn: 'Brazilian national championship tiers and prestigious Copa do Brasil knockout cup.',
    formatTh: 'ลีกอาชีพบราซิลระดับ 1-2 และฟุตบอลถ้วยน็อกเอาต์บราซิล',
    designDescEn: 'Gold sphere-and-wreath trophy wrapped in green-and-yellow ribbons.',
    designDescTh: 'ถ้วยทรงกลมทองคำล้อมช่อใบไม้ประดับริบบิ้นเขียวเหลือง',
    design: 'wreath_globe_cup',
    tierWeight: 89,
    primaryColor: '#facc15',
    secondaryColor: '#16a34a',
    ribbonColor: '#22c55e',
  }),
  entry({
    id: 'tr_arg_all',
    category: 'americas_africa',
    competitionType: 'league',
    nationId: 'arg',
    continent: 'south_america',
    leagueId: 'lg_arg_t1',
    nameEn: 'Argentine Primera Cup & Copa Argentina',
    nameTh: 'ลีกสูงสุดอาร์เจนตินาและฟุตบอลถ้วยอาร์เจนตินา',
    formatEn: 'Argentine top division championship and nationwide knockout tournament.',
    formatTh: 'แชมป์ลีกสูงสุดอาร์เจนตินาและศึกน็อกเอาต์แห่งอาร์เจนตินา',
    designDescEn: 'Silver-and-gold sun-emblem cup flying sky-blue and white ribbons.',
    designDescTh: 'ถ้วยเงินสลับทองตราดวงอาทิตย์พร้อมริบบิ้นฟ้าขาว',
    design: 'sun_emblem_cup',
    tierWeight: 88,
    primaryColor: '#f8fafc',
    secondaryColor: '#facc15',
    ribbonColor: '#38bdf8',
  }),
  entry({
    id: 'tr_na_af_dom',
    category: 'americas_africa',
    competitionType: 'league',
    nationId: 'usa',
    continent: 'north_america',
    leagueId: 'lg_usa_t1',
    nameEn: 'Americas & African National Shields (North America, Mexico, Egypt, Morocco, South Africa)',
    nameTh: 'แชมป์ลีกเมเจอร์ลีก เม็กซิโก อียิปต์ โมร็อกโก และแอฟริกาใต้',
    formatEn: 'Major North American Cup, Mexican Primera, Egyptian Shield, Moroccan Botola, and South African Premiership.',
    formatTh: 'เมเจอร์ลีก อเมริกาเหนือ เม็กซิโก อียิปต์ โมร็อกโก และแอฟริกาใต้',
    designDescEn: 'Sculpted metallic regional championship shield and crescent cup.',
    designDescTh: 'โล่และถ้วยแชมเปียนชิพประจำทวีปอเมริกาและแอฟริกา',
    design: 'crescent_spire_cup',
    tierWeight: 79,
    primaryColor: '#fbbf24',
    secondaryColor: '#0284c7',
    ribbonColor: '#0ea5e9',
  }),

  // === E. CONTINENTAL CLUB & WORLD TOURNAMENTS ===
  entry({
    id: 'tr_eur_champ_cup',
    category: 'continental',
    competitionType: 'continental_cup',
    continent: 'europe',
    nameEn: 'European Champions Cup',
    nameTh: 'ถ้วยสโมสรยุโรปใบใหญ่',
    formatEn: 'Top 32-36 European clubs from elite divisions battle through league phase, two-legged knockouts, and grand neutral-venue final.',
    formatTh: 'สุดยอด 32-36 สโมสรยุโรปดวลรอบแบ่งกลุ่มถึงน็อกเอาต์และนัดชิงสนามกลาง',
    designDescEn: 'Iconic tall silver "Big-Ears" amphora trophy with sweeping curved handles.',
    designDescTh: 'ถ้วยเงินหูกางขนาดใหญ่ระดับตำนานแห่งสโมสรยุโรป',
    design: 'big_ears_amphora',
    tierWeight: 99,
    primaryColor: '#f8fafc',
    secondaryColor: '#cbd5e1',
    ribbonColor: '#1e3a8a',
  }),
  entry({
    id: 'tr_eur_silver_conf_cup',
    category: 'continental',
    competitionType: 'continental_cup',
    continent: 'europe',
    nameEn: 'European Silver Cup & Conference Trophy',
    nameTh: 'ถ้วยสโมสรยุโรปใบกลางและใบเล็ก',
    formatEn: 'Second and third tier European continental club competitions for cup winners and top-six contenders.',
    formatTh: 'ถ้วยสโมสรยุโรประดับสองและระดับสามสำหรับทีมแชมป์บอลถ้วยและหัวตาราง',
    designDescEn: 'Handleless silver chalice on marbled plinth paired with fluted emerald-silver cup.',
    designDescTh: 'ถ้วยเงินไร้หูบนฐานหินอ่อนและถ้วยเงินลายมรกต',
    design: 'marbled_silver_chalice',
    tierWeight: 90,
    primaryColor: '#e2e8f0',
    secondaryColor: '#f59e0b',
    ribbonColor: '#ea580c',
  }),
  entry({
    id: 'tr_eur_super_cup',
    category: 'continental',
    competitionType: 'continental_cup',
    continent: 'europe',
    nameEn: 'European Continental Super Cup',
    nameTh: 'ยูโรเปียน ซูเปอร์คัพ',
    formatEn: 'Single showpiece final between European Champions Cup holders and European Silver Cup holders.',
    formatTh: 'ศึกแชมป์ชนแชมป์ระหว่างแชมป์ยุโรปใบใหญ่กับแชมป์ยุโรปใบกลาง',
    designDescEn: 'Fluted silver-and-emerald continental chalice on ribbed bronze plinth.',
    designDescTh: 'ถ้วยเงินลายมรกตบนแท่นสำริดชิงความเป็นหนึ่งแห่งทวีปยุโรป',
    design: 'emerald_conference_cup',
    tierWeight: 91,
    primaryColor: '#cbd5e1',
    secondaryColor: '#10b981',
    ribbonColor: '#0284c7',
  }),
  entry({
    id: 'tr_asia_champ_cup',
    category: 'continental',
    competitionType: 'continental_cup',
    continent: 'asia',
    nameEn: 'Asian Champions Cup Elite & Cup Two',
    nameTh: 'เอเชียน แชมเปียนส์ คัพ และ เอเชียน คัพ ทู',
    formatEn: 'Premier Asian continental club championship uniting East and West Asian champions.',
    formatTh: 'สุดยอดถ้วยสโมสรเอเชียรวมแชมป์จากเอเชียตะวันออกและตะวันตก',
    designDescEn: 'Radiant silver-and-gold spiral flame trophy symbolizing Asian club supremacy.',
    designDescTh: 'ถ้วยเปลวไฟเกลียวสีเงินและทองคำสัญลักษณ์เจ้ายุทธจักรสโมสรเอเชีย',
    design: 'spiral_flame',
    tierWeight: 92,
    primaryColor: '#f8fafc',
    secondaryColor: '#facc15',
    ribbonColor: '#ef4444',
  }),
  entry({
    id: 'tr_sa_liberators_cup',
    category: 'continental',
    competitionType: 'continental_cup',
    continent: 'south_america',
    nameEn: 'South American Liberators & Southern Cup',
    nameTh: 'โคปา ลิเบอร์ตาโดเรส และ โคปา ซูดาเมริกานา',
    formatEn: 'South American continental club championships contested across fierce away cauldrons.',
    formatTh: 'ศึกชิงแชมป์สโมสรทวีปอเมริกาใต้ทั้งถ้วยใบใหญ่และใบกลาง',
    designDescEn: 'Tiered wooden plinth topped by a gleaming silver globe and gold footballer figure.',
    designDescTh: 'ฐานไม้ซ้อนชั้นยอดลูกโลกเงินและรูปปั้นนักเตะทองคำ',
    design: 'liberators_figure',
    tierWeight: 94,
    primaryColor: '#e2e8f0',
    secondaryColor: '#78350f',
    ribbonColor: '#facc15',
  }),
  entry({
    id: 'tr_na_af_champions',
    category: 'continental',
    competitionType: 'continental_cup',
    continent: 'africa',
    nameEn: 'North American & African Champions Cups',
    nameTh: 'แชมเปียนส์ คัพ อเมริกาเหนือ และ แอฟริกัน แชมเปียนส์ คัพ',
    formatEn: 'Continental club championships for North America and Africa qualifying champions for the World Club Championship.',
    formatTh: 'แชมป์สโมสรทวีปอเมริกาเหนือและทวีปแอฟริกาคว้าตั๋วสู่สโมสรโลก',
    designDescEn: 'Engraved gold-and-silver continental spire cup.',
    designDescTh: 'ถ้วยยอดสูงสีทองสลับเงินประจำแชมป์สโมสรทวีป',
    design: 'crescent_spire_cup',
    tierWeight: 88,
    primaryColor: '#facc15',
    secondaryColor: '#0f172a',
    ribbonColor: '#10b981',
  }),
  entry({
    id: 'tr_world_club_cup',
    category: 'world_nations',
    competitionType: 'global_club_cup',
    nameEn: 'World Club Championship',
    nameTh: 'ฟุตบอลชิงแชมป์สโมสรโลก',
    formatEn: 'Continental champions from Europe, Asia, South America, North America, Africa, and Oceania clash for global club supremacy.',
    formatTh: 'แชมป์สโมสรจาก 6 ทวีปทั่วโลกโคจรมาชิงความเป็นสโมสรอันดับ 1 ของโลก',
    designDescEn: 'Sculpted golden orbital rings cradling a golden globe.',
    designDescTh: 'วงแหวนโคจรทองคำโอบอุ้มลูกโลกทองคำอันทรงเกียรติ',
    design: 'orbital_world_globe',
    tierWeight: 98,
    primaryColor: '#facc15',
    secondaryColor: '#f59e0b',
    ribbonColor: '#38bdf8',
  }),
  entry({
    id: 'tr_world_nations_cup',
    category: 'world_nations',
    competitionType: 'world_cup',
    nameEn: 'World Football Championship',
    nameTh: 'ฟุตบอลโลกชิงแชมป์โลก',
    formatEn: 'Quadrennial global tournament uniting 32-48 national teams from group stage to knockout final.',
    formatTh: 'มหกรรมฟุตบอลโลก 4 ปีครั้ง รวมทีมชาติทั่วโลกตั้งแต่รอบแบ่งกลุ่มถึงนัดชิงชนะเลิศ',
    designDescEn: 'Iconic golden spiral-ribbon globe trophy raised by victorious champions.',
    designDescTh: 'ถ้วยทองคำเกลียวริบบิ้นชูลูกโลกอันเป็นสัญลักษณ์สูงสุดของฟุตบอลโลก',
    design: 'spiral_ribbon_globe',
    tierWeight: 100,
    primaryColor: '#facc15',
    secondaryColor: '#eab308',
    ribbonColor: '#16a34a',
  }),
  entry({
    id: 'tr_continental_nations_cups',
    category: 'world_nations',
    competitionType: 'continental_nations_cup',
    nameEn: 'Continental Nations Championships (Europe, Asia, Americas, Africa, Gold Cup)',
    nameTh: 'ชิงแชมป์แห่งชาติทวีป (ยูโร เอเชียนคัพ โคปาอเมริกา แอฟริกา โกลด์คัพ)',
    formatEn: 'Quadrennial continental championships across Europe, Asia, South America, Africa, and North America.',
    formatTh: 'ศึกชิงแชมป์ทีมชาติระดับทวีปทั้งยุโรป เอเชีย อเมริกาใต้ แอฟริกา และอเมริกาเหนือ',
    designDescEn: 'Silver lotus-petal bowl and classical amphora continental national cups.',
    designDescTh: 'ถ้วยกลีบบัวเงินและแอมฟอราเงินชิงแชมป์ทีมชาติประจำทวีป',
    design: 'lotus_bowl',
    tierWeight: 96,
    primaryColor: '#f8fafc',
    secondaryColor: '#0284c7',
    ribbonColor: '#facc15',
  }),

  // === F. INDIVIDUAL HONOURS ===
  entry({
    id: 'aw_world_best',
    category: 'awards',
    competitionType: 'individual_award',
    nameEn: 'World Golden Ball',
    nameTh: 'รางวัลนักเตะยอดเยี่ยมแห่งปีของโลก (ลูกบอลทองคำ)',
    formatEn: 'Awarded annually to the highest-performing Tier 1 player in world football.',
    formatTh: 'รางวัลเกียรติยศสูงสุดสำหรับนักเตะที่ทำผลงานยอดเยี่ยมที่สุดในโลกประจำปี',
    designDescEn: 'Faceted golden football resting upon sculpted golden crystal pedestal.',
    designDescTh: 'ลูกบอลทองคำสลักลายตั้งบนฐานผลึกทองคำเรืองแสง',
    design: 'golden_ball',
    tierWeight: 99,
    primaryColor: '#facc15',
    secondaryColor: '#78350f',
    ribbonColor: '#fde047',
  }),
  entry({
    id: 'aw_golden_boot',
    category: 'awards',
    competitionType: 'individual_award',
    nameEn: 'League Golden Boot & Playmaker Trophy',
    nameTh: 'รางวัลดาวซัลโวสูงสุด Golden Boot',
    formatEn: 'Awarded to the top goalscorers and creative assist leaders each season.',
    formatTh: 'รางวัลเกียรติยศสำหรับยอดดาวยิงและจอมแอสซิสต์ประจำฤดูกาล',
    designDescEn: 'Solid 16-bit sculpted golden football boot mounted on obsidian plinth.',
    designDescTh: 'สตั๊ดทองคำหล่อขึ้นรูปตั้งบนแท่นสีดำขลับ',
    design: 'golden_boot',
    tierWeight: 87,
    primaryColor: '#fbbf24',
    secondaryColor: '#1e293b',
    ribbonColor: '#ef4444',
  }),
  entry({
    id: 'aw_golden_glove',
    category: 'awards',
    competitionType: 'individual_award',
    nameEn: 'Golden Glove & Young Golden Boy',
    nameTh: 'รางวัลผู้รักษาประตูยอดเยี่ยม และ ดาวรุ่งยอดเยี่ยม',
    formatEn: 'Seasonal honors for elite goalkeepers, breakout U-21 stars, League Player of the Season, and Manager of the Year.',
    formatTh: 'รางวัลยอดนายทวาร ดาวรุ่งอายุไม่เกิน 21 ปี นักเตะยอดเยี่ยมประจำลีก และผู้จัดการทีมยอดเยี่ยม',
    designDescEn: 'Sculpted golden goalkeeper glove & crowned star crest pedestal.',
    designDescTh: 'ถุงมือทองคำและโล่ดาวทองเกียรติยศประจำฤดูกาล',
    design: 'golden_glove',
    tierWeight: 86,
    primaryColor: '#facc15',
    secondaryColor: '#0ea5e9',
    ribbonColor: '#22c55e',
  }),
  entry({
    id: 'aw_manager_year',
    category: 'awards',
    competitionType: 'individual_award',
    nameEn: 'Manager of the Year Laurel',
    nameTh: 'รางวัลผู้จัดการทีมยอดเยี่ยมแห่งปี',
    formatEn: 'Awarded to head coaches delivering league titles, promotions, or unbeaten domestic runs.',
    formatTh: 'มอบแก่ผู้จัดการทีมที่พาทีมคว้าแชมป์ เลื่อนชั้น หรือสร้างสถิติไร้พ่ายสุดยอดเยี่ยม',
    designDescEn: 'Golden tactical whistle & laurel crown emblem on mahogany base.',
    designDescTh: 'นกหวีดทองคำประดับช่อมะกอกเกียรติยศบนฐานไม้มะฮอกกานี',
    design: 'manager_laurel',
    tierWeight: 90,
    primaryColor: '#facc15',
    secondaryColor: '#10b981',
    ribbonColor: '#f59e0b',
  }),
];

export const TROPHY_BY_ID: Record<string, TrophyCompendiumEntry> = Object.fromEntries(
  TROPHY_COMPENDIUM.map((item) => [item.id, item]),
);

export function resolveCompetitionTrophyId(params: {
  competitionType: CompetitionType | 'individual_award';
  nationId?: string;
  continent?: ContinentId;
  leagueId?: string;
  awardId?: string;
}): string {
  if (params.awardId) {
    if (params.awardId === 'world_best') return 'aw_world_best';
    if (params.awardId === 'golden_boot' || params.awardId === 'playmaker') return 'aw_golden_boot';
    if (params.awardId === 'manager_of_year') return 'aw_manager_year';
    return 'aw_golden_glove';
  }

  if (params.leagueId && TROPHY_COMPENDIUM.some((t) => t.leagueId === params.leagueId)) {
    return TROPHY_COMPENDIUM.find((t) => t.leagueId === params.leagueId)!.id;
  }

  switch (params.competitionType) {
    case 'world_cup':
      return 'tr_world_nations_cup';
    case 'global_club_cup':
      return 'tr_world_club_cup';
    case 'continental_nations_cup':
      return 'tr_continental_nations_cups';
    case 'continental_cup':
      if (params.continent === 'asia') return 'tr_asia_champ_cup';
      if (params.continent === 'south_america') return 'tr_sa_liberators_cup';
      if (params.continent === 'north_america' || params.continent === 'africa') {
        return 'tr_na_af_champions';
      }
      return 'tr_eur_champ_cup';
    case 'super_cup':
      if (params.nationId === 'tha') return 'tr_tha_super_cup';
      if (params.nationId === 'eng') return 'tr_eng_super_cup';
      if (params.nationId === 'esp') return 'tr_esp_cup';
      if (params.nationId === 'ita') return 'tr_ita_cup';
      if (params.nationId === 'ger') return 'tr_ger_cup';
      if (params.nationId === 'fra') return 'tr_fra_cup';
      return 'tr_eng_super_cup';
    case 'league_cup':
      if (params.nationId === 'tha') return 'tr_tha_cups';
      if (params.nationId === 'eng') return 'tr_eng_league_cup';
      return 'tr_eng_league_cup';
    case 'domestic_cup':
      if (params.nationId === 'eng') return 'tr_eng_fa_cup';
      if (params.nationId === 'esp') return 'tr_esp_cup';
      if (params.nationId === 'ita') return 'tr_ita_cup';
      if (params.nationId === 'ger') return 'tr_ger_cup';
      if (params.nationId === 'fra') return 'tr_fra_cup';
      if (params.nationId === 'tha') return 'tr_tha_cups';
      if (params.nationId === 'jpn') return 'tr_jpn_all';
      if (params.nationId === 'kor') return 'tr_kor_all';
      if (params.nationId === 'bra') return 'tr_bra_all';
      if (params.nationId === 'arg') return 'tr_arg_all';
      return 'tr_eur_other_t1';
    case 'league':
    case 'grassroots':
    default:
      if (params.nationId === 'eng') return 'tr_eng_t1';
      if (params.nationId === 'esp') return 'tr_esp_t1';
      if (params.nationId === 'ita') return 'tr_ita_t1';
      if (params.nationId === 'ger') return 'tr_ger_t1';
      if (params.nationId === 'fra') return 'tr_fra_t1';
      if (params.nationId === 'tha') return 'tr_tha_t1';
      if (params.nationId === 'jpn') return 'tr_jpn_all';
      if (params.nationId === 'kor') return 'tr_kor_all';
      if (params.nationId === 'ksa' || params.nationId === 'aus') return 'tr_ksa_aus_all';
      if (params.nationId === 'bra') return 'tr_bra_all';
      if (params.nationId === 'arg') return 'tr_arg_all';
      if (params.continent === 'north_america' || params.continent === 'africa') return 'tr_na_af_dom';
      return 'tr_eur_other_t1';
  }
}

export function resolveCompetitionMetadata(params: {
  competitionType: 'super_cup' | 'domestic_cup' | 'league_cup' | 'continental_cup' | 'global_club_cup';
  nationId: string;
  nationEn: string;
  nationTh: string;
  continent: ContinentId;
  clubReputation?: number;
  league?: League;
  club?: Club;
}): { trophyId: string; nameEn: string; nameTh: string } {
  const { competitionType, nationId, nationEn, nationTh, continent, clubReputation = 75 } = params;
  if (competitionType === 'super_cup') {
    if (nationId === 'eng') {
      return {
        trophyId: 'tr_eng_super_cup',
        nameEn: 'English Charity Community Shield',
        nameTh: enforceThaiBilateralSpacing('คอมมูนิตี้ ชิลด์ อังกฤษ'),
      };
    }
    if (nationId === 'tha') {
      return {
        trophyId: 'tr_tha_super_cup',
        nameEn: 'Thai Champions Super Cup',
        nameTh: enforceThaiBilateralSpacing('ไทยแลนด์ แชมเปียนส์ คัพ'),
      };
    }
    if (nationId === 'esp') {
      return {
        trophyId: 'tr_esp_cup',
        nameEn: 'Spanish Super Cup',
        nameTh: enforceThaiBilateralSpacing('ซูเปอร์คัพ สเปน'),
      };
    }
    if (nationId === 'ita') {
      return {
        trophyId: 'tr_ita_cup',
        nameEn: 'Italian Super Cup',
        nameTh: enforceThaiBilateralSpacing('ซูเปอร์คัพ อิตาลี'),
      };
    }
    if (nationId === 'ger') {
      return {
        trophyId: 'tr_ger_cup',
        nameEn: 'German Super Cup',
        nameTh: enforceThaiBilateralSpacing('ซูเปอร์คัพ เยอรมนี'),
      };
    }
    if (nationId === 'fra') {
      return {
        trophyId: 'tr_fra_cup',
        nameEn: 'French Champions Trophy',
        nameTh: enforceThaiBilateralSpacing('ซูเปอร์คัพ ฝรั่งเศส'),
      };
    }
    return {
      trophyId: resolveCompetitionTrophyId({ competitionType: 'super_cup', nationId, continent }),
      nameEn: `${nationEn} Super Cup`,
      nameTh: enforceThaiBilateralSpacing(`ซูเปอร์คัพ ${nationTh}`),
    };
  }

  if (competitionType === 'domestic_cup') {
    if (nationId === 'eng') {
      return {
        trophyId: 'tr_eng_fa_cup',
        nameEn: 'English Heritage Challenge Cup',
        nameTh: enforceThaiBilateralSpacing('ฟุตบอลถ้วยเอฟเอ อังกฤษ'),
      };
    }
    if (nationId === 'esp') {
      return {
        trophyId: 'tr_esp_cup',
        nameEn: "Spanish Royal King's Cup",
        nameTh: enforceThaiBilateralSpacing('ฟุตบอลถ้วยสเปน'),
      };
    }
    if (nationId === 'ita') {
      return {
        trophyId: 'tr_ita_cup',
        nameEn: 'Italian National Cup',
        nameTh: enforceThaiBilateralSpacing('ฟุตบอลถ้วยอิตาลี'),
      };
    }
    if (nationId === 'ger') {
      return {
        trophyId: 'tr_ger_cup',
        nameEn: 'German National Pokal Cup',
        nameTh: enforceThaiBilateralSpacing('ฟุตบอลถ้วยเยอรมนี'),
      };
    }
    if (nationId === 'fra') {
      return {
        trophyId: 'tr_fra_cup',
        nameEn: 'French National Coupe',
        nameTh: enforceThaiBilateralSpacing('ฟุตบอลถ้วยฝรั่งเศส'),
      };
    }
    if (nationId === 'tha') {
      return {
        trophyId: 'tr_tha_cups',
        nameEn: 'Thai National FA Cup',
        nameTh: enforceThaiBilateralSpacing('ไทย เอฟเอ คัพ'),
      };
    }
    if (nationId === 'jpn') {
      return {
        trophyId: 'tr_jpn_all',
        nameEn: "Emperor's Heritage Cup",
        nameTh: enforceThaiBilateralSpacing('ฟุตบอลถ้วยจักรพรรดิ ญี่ปุ่น'),
      };
    }
    if (nationId === 'kor') {
      return {
        trophyId: 'tr_kor_all',
        nameEn: 'Korean National Cup',
        nameTh: enforceThaiBilateralSpacing('ฟุตบอลถ้วยเกาหลีใต้'),
      };
    }
    if (nationId === 'bra') {
      return {
        trophyId: 'tr_bra_all',
        nameEn: 'Copa do Brasil',
        nameTh: enforceThaiBilateralSpacing('ฟุตบอลถ้วยบราซิล'),
      };
    }
    if (nationId === 'arg') {
      return {
        trophyId: 'tr_arg_all',
        nameEn: 'Copa Argentina',
        nameTh: enforceThaiBilateralSpacing('ฟุตบอลถ้วยอาร์เจนตินา'),
      };
    }
    return {
      trophyId: resolveCompetitionTrophyId({ competitionType: 'domestic_cup', nationId, continent }),
      nameEn: `${nationEn} National Cup`,
      nameTh: enforceThaiBilateralSpacing(`ฟุตบอลถ้วย ${nationTh}`),
    };
  }

  if (competitionType === 'league_cup') {
    if (nationId === 'eng') {
      return {
        trophyId: 'tr_eng_league_cup',
        nameEn: 'English League Challenge Cup',
        nameTh: enforceThaiBilateralSpacing('ลีกคัพ อังกฤษ'),
      };
    }
    if (nationId === 'tha') {
      return {
        trophyId: 'tr_tha_cups',
        nameEn: 'Thai Pro League Cup',
        nameTh: enforceThaiBilateralSpacing('ไทย ลีก คัพ'),
      };
    }
    return {
      trophyId: resolveCompetitionTrophyId({ competitionType: 'league_cup', nationId, continent }),
      nameEn: `${nationEn} Pro League Cup`,
      nameTh: enforceThaiBilateralSpacing(`ลีกคัพ ${nationTh}`),
    };
  }

  if (competitionType === 'global_club_cup') {
    return {
      trophyId: 'tr_world_club_cup',
      nameEn: 'World Club Championship',
      nameTh: enforceThaiBilateralSpacing('ฟุตบอลชิงแชมป์สโมสรโลก'),
    };
  }

  // Continental Cup tiers
  if (continent === 'europe') {
    if (clubReputation >= 79) {
      return {
        trophyId: 'tr_eur_champ_cup',
        nameEn: 'European Champions Cup',
        nameTh: enforceThaiBilateralSpacing('ถ้วยสโมสรยุโรปใบใหญ่'),
      };
    }
    if (clubReputation >= 71) {
      return {
        trophyId: 'tr_eur_silver_conf_cup',
        nameEn: 'European Silver Cup',
        nameTh: enforceThaiBilateralSpacing('ถ้วยสโมสรยุโรปใบกลาง'),
      };
    }
    return {
      trophyId: 'tr_eur_silver_conf_cup',
      nameEn: 'European Conference Trophy',
      nameTh: enforceThaiBilateralSpacing('ถ้วยสโมสรยุโรปใบเล็ก'),
    };
  }
  if (continent === 'asia') {
    return {
      trophyId: 'tr_asia_champ_cup',
      nameEn: clubReputation >= 66 ? 'Asian Champions Cup Elite' : 'Asian Champions Cup Two',
      nameTh: enforceThaiBilateralSpacing(
        clubReputation >= 66 ? 'เอเชียน แชมเปียนส์ คัพ' : 'เอเชียน คัพ ทู',
      ),
    };
  }
  if (continent === 'south_america') {
    return {
      trophyId: 'tr_sa_liberators_cup',
      nameEn: clubReputation >= 72 ? 'South American Liberators Cup' : 'South American Southern Cup',
      nameTh: enforceThaiBilateralSpacing(
        clubReputation >= 72 ? 'โคปา ลิเบอร์ตาโดเรส อเมริกาใต้' : 'โคปา ซูดาเมริกานา',
      ),
    };
  }
  if (continent === 'north_america') {
    return {
      trophyId: 'tr_na_af_champions',
      nameEn: 'North American Champions Cup',
      nameTh: enforceThaiBilateralSpacing('แชมเปียนส์ คัพ อเมริกาเหนือ'),
    };
  }
  if (continent === 'africa') {
    return {
      trophyId: 'tr_na_af_champions',
      nameEn: 'African Champions Cup',
      nameTh: enforceThaiBilateralSpacing('แอฟริกัน แชมเปียนส์ คัพ'),
    };
  }
  return {
    trophyId: 'tr_asia_champ_cup',
    nameEn: 'Oceania Champions Cup',
    nameTh: enforceThaiBilateralSpacing('แชมเปียนส์ คัพ โอเชียเนีย'),
  };
}

export function getDesignLabel(design: PixelTrophyDesign): string {
  return design.replace(/_/g, ' ');
}
