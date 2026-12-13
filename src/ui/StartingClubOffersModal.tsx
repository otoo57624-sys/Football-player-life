import { DREAM_TEAM_STAFF, isDreamTeamClub } from '../data/dreamTeamCatalog';
import { getSquadRoleLabel, getTacticalStyleLabel, tr } from '../data/i18n';
import { pixelAudio } from '../engine/audio';
import { getClubDisplayName } from '../engine/careerEngine';
import type { Language, PlayerState, StartingClubOffer, WorldState } from '../engine/types';
import { PixelIcon } from './PixelIcon';
import { PixelClubCrest, PixelNationCrest } from './PixelPortrait';

type StartingClubOffersModalProps = {
  offers: StartingClubOffer[];
  player: PlayerState;
  world: WorldState;
  language: Language;
  onSelectOffer: (offer: StartingClubOffer) => void;
};

export function StartingClubOffersModal({
  offers,
  player,
  world,
  language,
  onSelectOffer,
}: StartingClubOffersModalProps) {
  const birthNation = world.nations.find((n) => n.id === player.birth.nationId);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-5 bg-slate-950/90 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={tr(language, 'Starting Club Offers', 'ข้อเสนอสโมสรเริ่มต้นอาชีพ')}
    >
      <div className="pixel-panel-gold animate-modal-in w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-[#0b101d] p-4 sm:p-5 space-y-4">
        {/* Header Banner */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-amber-400/40 pb-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 bg-amber-950/90 border border-amber-400/60 px-2.5 py-1 text-[11px] font-bold text-amber-200">
              <PixelIcon id="contract" size={14} />
              <span>{tr(language, 'PRO CONTRACT OFFERS', 'ข้อเสนอสัญญาอาชีพฉบับแรก')}</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-amber-300 leading-tight">
              {tr(language, 'Choose Your Starting Club', 'เลือกสโมสรเริ่มต้นอาชีพของคุณ')}
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              {tr(
                language,
                `${offers.length} clubs have scouted your youth profile and tabled opening contracts. Sign with one to launch Season 1!`,
                `มีสโมสรจำนวน ${offers.length} ทีมยื่นสัญญาเปิดตัวเข้ามาหลังเห็นพรสวรรค์ของคุณ เลือกเซ็นกับ 1 สโมสรเพื่อลุยฤดูกาลที่ 1`,
              )}
            </p>
          </div>

          {/* Player Origin Badge */}
          <div className="pixel-well px-3 py-2 flex items-center gap-2.5 text-xs shrink-0">
            {birthNation && <PixelNationCrest nation={birthNation} size={26} />}
            <div>
              <div className="font-bold text-slate-100">{player.name}</div>
              <div className="text-[11px] text-amber-300 tabular-nums">
                {player.primaryRole} · OVR {player.ovr} ·{' '}
                {birthNation ? (language === 'th' ? birthNation.nameTh : birthNation.nameEn) : ''}
              </div>
            </div>
          </div>
        </div>

        {/* Offers Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {offers.map((offer) => {
            const club = world.clubs[offer.clubId];
            const league =
              world.leagues.find((l) => l.clubIds.includes(offer.clubId)) ??
              (club ? world.leagues.find((l) => l.id === club.leagueId) : undefined);
            const nation = world.nations.find((n) => n.id === offer.nationId);
            const isDreamTeam = isDreamTeamClub(offer.clubId) || isDreamTeamClub(club);
            const displayClubName = club
              ? getClubDisplayName(club, language)
              : offer.clubId;
            const displayLeagueName = league
              ? language === 'th'
                ? league.nameTh
                : league.nameEn
              : tr(language, `Division ${offer.tier}`, `ดิวิชัน ${offer.tier}`);

            return (
              <div
                key={offer.id}
                className={`p-3.5 flex flex-col justify-between gap-3 transition-transform ${
                  isDreamTeam
                    ? 'pixel-panel-gold bg-gradient-to-br from-blue-950/90 via-slate-900 to-amber-950/40 border-amber-400'
                    : 'pixel-panel hover:border-sky-400/70'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {club && <PixelClubCrest club={club} size={46} className="shrink-0" />}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm sm:text-base font-bold text-slate-100 truncate">
                            {displayClubName}
                          </span>
                          {isDreamTeam && (
                            <span className="bg-amber-400 text-slate-950 px-1.5 py-0.5 text-[10px] font-bold uppercase shrink-0 border border-amber-200">
                              {tr(language, 'RARE ELITE OFFER', 'ข้อเสนอทีมเต็งสุดหายาก')}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-300 mt-0.5 flex-wrap">
                          {nation && <PixelNationCrest nation={nation} size={16} />}
                          <span>{displayLeagueName}</span>
                          <span>·</span>
                          <span className="text-sky-300 font-bold tabular-nums">
                            {offer.tier === 0
                              ? tr(language, 'Academy / Grassroots', 'อคาเดมี / เยาวชน')
                              : tr(language, `Tier ${offer.tier}`, `ระดับดิวิชัน ${offer.tier}`)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-[10px] text-slate-400">
                        {tr(language, 'Prestige', 'ชื่อเสียง')}
                      </div>
                      <div className="font-pixel text-xs text-amber-300 tabular-nums">
                        {offer.reputation}
                      </div>
                    </div>
                  </div>

                  {/* Tactical & Staff Details */}
                  <div className="pixel-well p-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
                    <div className="text-slate-300">
                      {tr(language, 'Head Coach', 'กุนซือ')}:{' '}
                      <span className="text-slate-100 font-bold">
                        {isDreamTeam && language === 'th'
                          ? DREAM_TEAM_STAFF.managerNameTh
                          : club?.managerName ?? offer.managerName}
                      </span>
                    </div>
                    <div className="text-slate-300">
                      {tr(language, 'Style', 'สไตล์')}:{' '}
                      <span className="text-sky-300 font-bold">
                        {getTacticalStyleLabel(offer.tacticalStyle, language)}
                      </span>
                    </div>
                    <div className="text-slate-300">
                      {tr(language, 'Squad Role', 'บทบาท')}:{' '}
                      <span className="text-emerald-300 font-bold">
                        {getSquadRoleLabel(offer.squadRole, language)}
                      </span>
                    </div>
                    <div className="text-slate-300 tabular-nums">
                      {tr(language, 'Contract', 'สัญญา')}:{' '}
                      <span className="text-slate-100 font-bold">
                        {offer.years} {tr(language, 'yrs', 'ปี')}
                      </span>
                    </div>
                  </div>

                  {isDreamTeam && (
                    <div className="bg-blue-950/75 border border-amber-400/50 px-2.5 py-1.5 text-[11px] text-amber-200 leading-snug space-y-1">
                      <div>
                        {tr(
                          language,
                          `Backed by Main Sponsor ${DREAM_TEAM_STAFF.sponsorName} at Daniel Golden Dome — 22 named stars & wildcard Ball Boy ${DREAM_TEAM_STAFF.ballBoyName}!`,
                          `หนุนหลังโดยสปอนเซอร์ ${DREAM_TEAM_STAFF.sponsorNameTh} ที่สนาม แดเนียล โกลเดน โดม พร้อมเพื่อนร่วมทีม 22 คนครบชุดและเด็กเก็บบอล ${DREAM_TEAM_STAFF.ballBoyNameTh}`,
                        )}
                      </div>
                      <div className="text-amber-300 font-semibold">
                        {tr(
                          language,
                          'Warning: Fierce Starting XI battle vs Jeng, Man, iPhone, Wai & Smart + strict Coach Pathapee expectations!',
                          'คำเตือน: ต้องแย่งตัวจริงสุดเดือดกับ เจ๋ง, มั่น, ไอโฟน, หวาย และ สมาร์ท พร้อมความกดดันระดับสูงจากโค้ช ปฐพี',
                        )}
                      </div>
                    </div>
                  )}

                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    {language === 'th' ? offer.tagTh : offer.tagEn}
                  </p>
                </div>

                {/* Financials + Sign CTA */}
                <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-700/60">
                  <div className="text-xs tabular-nums">
                    <div className="font-bold text-emerald-300">
                      ${offer.weeklyWage.toLocaleString()}/{tr(language, 'wk', 'สัปดาห์')}
                    </div>
                    <div className="text-[11px] text-amber-300">
                      {tr(language, 'Bonus', 'โบนัสเซ็น')}: +${offer.signingBonus.toLocaleString()}
                    </div>
                  </div>

                  <button
                    type="button"
                    onMouseEnter={() => pixelAudio.playSfx('hover')}
                    onClick={() => {
                      pixelAudio.playSfx('celebrate');
                      onSelectOffer(offer);
                    }}
                    className={`pixel-btn px-3.5 py-2 text-xs font-bold flex items-center gap-1.5 shrink-0 ${
                      isDreamTeam ? 'pixel-btn-gold text-slate-950' : 'pixel-btn-emerald'
                    }`}
                  >
                    <PixelIcon id="contract" size={14} />
                    <span>{tr(language, 'Sign Contract', 'เซ็นสัญญาร่วมทัพ')}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
