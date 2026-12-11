import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { enforceThaiBilateralSpacing, tr } from '../data/i18n';
import { pixelAudio } from '../engine/audio';
import { resolveFixtureClub } from '../engine/careerEngine';
import {
  generateLockerRoomThread,
  getArchetypeLabel,
  getRoleTagLabel,
  markLockerRoomRead,
  replyToLockerRoomMessage,
  syncLockerRoomContacts,
} from '../engine/lockerRoomEngine';
import type {
  Club,
  Language,
  LockerRoomNpcRecord,
  MatchSession,
  PlayerState,
  WorldState,
} from '../engine/types';
import { PixelIcon } from './PixelIcon';
import { PixelClubCrest, PixelPortrait } from './PixelPortrait';

type LockerRoomChatModalProps = {
  open: boolean;
  language: Language;
  player: PlayerState;
  world: WorldState;
  matchSession?: MatchSession;
  onClose: () => void;
  onUpdateState: (nextPlayer: PlayerState, nextWorld: WorldState) => void;
};

function getRelationshipBadgeStyle(rel: number): string {
  if (rel >= 70) return 'bg-emerald-950/90 text-emerald-300 border-emerald-400/70';
  if (rel >= 20) return 'bg-sky-950/90 text-sky-200 border-sky-400/60';
  if (rel <= -20) return 'bg-rose-950/90 text-rose-300 border-rose-400/70';
  return 'bg-slate-900 text-slate-300 border-slate-600';
}

function getRoleTagStyle(tag: LockerRoomNpcRecord['roleTag']): string {
  if (tag === 'best_friend') return 'bg-emerald-800/80 text-emerald-100 border-emerald-400/70';
  if (tag === 'position_rival' || tag === 'tension') {
    return 'bg-rose-900/80 text-rose-100 border-rose-400/70';
  }
  if (tag === 'captain') return 'bg-amber-400 text-slate-950 border-amber-200';
  if (tag === 'coach') return 'bg-cyan-900/85 text-cyan-100 border-cyan-400/70';
  if (tag === 'mentor') return 'bg-indigo-900/85 text-indigo-100 border-indigo-400/70';
  return 'bg-slate-800 text-slate-200 border-slate-600';
}

export function LockerRoomChatModal({
  open,
  language,
  player,
  world,
  matchSession,
  onClose,
  onUpdateState,
}: LockerRoomChatModalProps) {
  const [phoneView, setPhoneView] = useState<'chat' | 'roster' | 'memories'>('chat');
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
  const feedEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    if ((player.lockerRoom?.unreadCount ?? 0) > 0) {
      const readPlayer = markLockerRoomRead(player);
      if (readPlayer !== player) {
        onUpdateState(readPlayer, world);
      }
    }
  }, [open, player, world, onUpdateState]);

  useEffect(() => {
    if (!open || phoneView !== 'chat') return;
    const t = window.setTimeout(() => {
      feedEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 60);
    return () => window.clearTimeout(t);
  }, [open, phoneView, player.lockerRoom?.messages.length]);

  if (!open || typeof document === 'undefined') return null;

  const club: Club = resolveFixtureClub(player.contract.clubId, world);
  const syncedLocker = player.lockerRoom?.contacts.length
    ? player.lockerRoom
    : syncLockerRoomContacts(player, world);
  const contacts = syncedLocker.contacts;
  const messages = syncedLocker.messages;
  const memories = [...(player.careerMemories ?? [])].reverse();
  const teamChemistry = 50 + (player.offPitch?.teammateChemistryBoost ?? 0);

  const selectedContact = selectedContactId
    ? contacts.find((c) => c.id === selectedContactId) ?? null
    : null;

  const handleReply = (messageId: string, replyId: string) => {
    pixelAudio.playSfx('stamp');
    const res = replyToLockerRoomMessage(player, world, messageId, replyId);
    onUpdateState(res.player, res.world);
  };

  const handlePullLatestBanter = () => {
    pixelAudio.playSfx('camera');
    const context = matchSession
      ? matchSession.phase === 'fulltime'
        ? 'post_match'
        : 'pre_match'
      : 'hub';
    const nextPlayer = generateLockerRoomThread({
      player,
      world,
      context,
      session: matchSession,
      seed: `MANUAL_CHAT::${world.seed}::s${world.season}::w${world.week}::${messages.length}`,
      forceRefresh: true,
    });
    onUpdateState(markLockerRoomRead(nextPlayer), world);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[63] bg-black/85 backdrop-blur-[1px] flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      {/* 16-Bit Handheld Slate Phone / Locker Tablet Shell */}
      <div className="pixel-panel animate-modal-in w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden bg-[#0a101f] border-4 border-slate-500 shadow-[0_20px_60px_rgba(2,6,23,0.95)]">
        {/* Top Handheld Bezel Strip */}
        <div
          className="h-2.5 w-full border-b border-slate-950"
          style={{
            background: `linear-gradient(90deg, ${club.primaryColor}, ${club.accentColor}, ${club.secondaryColor})`,
          }}
        />

        {/* Phone Header Bar */}
        <div className="bg-[#0e172c] border-b-2 border-slate-700 px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="pixel-well p-1 shrink-0">
              <PixelClubCrest club={club} size={24} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <PixelIcon id="chat" size={14} className="shrink-0 text-amber-300" />
                <h2 className="text-xs sm:text-sm font-bold text-amber-300 truncate">
                  {tr(language, 'Club Locker-Room Chat', 'แชทกลุ่มห้องแต่งตัวสโมสร')}
                </h2>
              </div>
              <p className="text-[11px] text-sky-200/90 truncate tabular-nums">
                {language === 'th' ? club.nameTh || club.name : club.name} ·{' '}
                {tr(language, 'Chemistry', 'เคมีทีม')} {teamChemistry}% ·{' '}
                {contacts.length}/15 {tr(language, 'NPCs', 'สมาชิก')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handlePullLatestBanter}
              className="pixel-btn pixel-btn-emerald px-2.5 py-1 text-[11px] font-bold flex items-center gap-1"
            >
              <PixelIcon id="megaphone" size={13} />
              <span>{tr(language, 'Ping Squad', 'ทักกลุ่มทีม')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                pixelAudio.playSfx('click');
                onClose();
              }}
              className="pixel-btn pixel-btn-slate px-2.5 py-1 text-[11px] font-bold"
            >
              {tr(language, 'Close', 'ปิด')}
            </button>
          </div>
        </div>

        {/* Navigation Tabs inside Handheld Phone */}
        <div className="bg-[#080d1a] border-b border-slate-800 px-3 py-1.5 flex items-center gap-1.5">
          {(
            [
              {
                id: 'chat' as const,
                en: `Group Thread (${messages.length})`,
                th: enforceThaiBilateralSpacing(`ห้องแชท (${messages.length})`),
              },
              {
                id: 'roster' as const,
                en: `Bonds & Roles (${contacts.length})`,
                th: enforceThaiBilateralSpacing(`ความสัมพันธ์ (${contacts.length})`),
              },
              {
                id: 'memories' as const,
                en: `Memory Log (${memories.length})`,
                th: enforceThaiBilateralSpacing(`ความทรงจำ (${memories.length})`),
              },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                pixelAudio.playSfx('click');
                setPhoneView(t.id);
              }}
              className={`pixel-btn px-2.5 py-1 text-[11px] font-bold ${
                phoneView === t.id ? 'pixel-btn-gold text-slate-950' : 'pixel-btn-slate'
              }`}
            >
              {tr(language, t.en, t.th)}
            </button>
          ))}
        </div>

        {/* Horizontal Squad Contacts Strip (always visible in Chat view) */}
        {phoneView === 'chat' && contacts.length > 0 && (
          <div className="bg-[#0b1324] border-b border-slate-800 px-3 py-2 flex items-center gap-2 overflow-x-auto">
            {contacts.map((c) => {
              const isSelected = selectedContactId === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    pixelAudio.playSfx('click');
                    setSelectedContactId((prev) => (prev === c.id ? null : c.id));
                  }}
                  className={`shrink-0 flex items-center gap-1.5 px-2 py-1 border text-left transition-colors ${
                    isSelected
                      ? 'bg-amber-950/75 border-amber-400'
                      : 'bg-slate-900/90 border-slate-700 hover:border-sky-400/60'
                  }`}
                >
                  <PixelPortrait
                    appearance={c.appearance}
                    kitPrimary={c.stillSameClub ? club.primaryColor : '#334155'}
                    kitSecondary={c.stillSameClub ? club.secondaryColor : '#cbd5e1'}
                    kitAccent={c.stillSameClub ? club.accentColor : '#94a3b8'}
                    size={26}
                  />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold text-white truncate max-w-[78px]">
                      {c.name}
                    </p>
                    <p
                      className={`text-[9px] font-bold tabular-nums ${
                        c.relationship >= 40
                          ? 'text-emerald-300'
                          : c.relationship <= -20
                            ? 'text-rose-300'
                            : 'text-sky-200'
                      }`}
                    >
                      {c.relationship > 0 ? `+${c.relationship}` : c.relationship}
                      {!c.stillSameClub ? ' (EX)' : ''}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Selected Contact Profile Strip */}
        {phoneView === 'chat' && selectedContact && (
          <div className="bg-slate-900/95 border-b border-amber-400/40 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-amber-300">{selectedContact.name}</span>
              <span className={`px-1.5 py-0.5 border text-[10px] font-bold ${getRoleTagStyle(selectedContact.roleTag)}`}>
                {getRoleTagLabel(selectedContact.roleTag, language)}
              </span>
              <span className="px-1.5 py-0.5 bg-slate-950 border border-slate-600 text-sky-200 text-[10px] font-bold">
                {getArchetypeLabel(selectedContact.archetype, language)}
              </span>
              {!selectedContact.stillSameClub && (
                <span className="px-1.5 py-0.5 bg-slate-800 border border-slate-500 text-slate-300 text-[10px]">
                  {tr(language, `Ex-${selectedContact.clubName}`, enforceThaiBilateralSpacing(`อดีตทีม ${selectedContact.clubName}`))}
                </span>
              )}
            </div>
            <span className={`px-2 py-0.5 border text-[10px] font-bold tabular-nums ${getRelationshipBadgeStyle(selectedContact.relationship)}`}>
              {tr(language, 'Bond', 'ความสนิท')}:{' '}
              {selectedContact.relationship > 0
                ? `+${selectedContact.relationship}`
                : selectedContact.relationship}
            </span>
          </div>
        )}

        {/* Main Phone Content Viewport */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3 bg-[#060a14]">
          {phoneView === 'chat' && (
            <>
              {messages.length === 0 ? (
                <div className="pixel-panel-dark p-5 text-center space-y-2">
                  <p className="text-xs sm:text-sm font-bold text-slate-200">
                    {tr(
                      language,
                      'The locker room group chat is quiet right now.',
                      'แชทกลุ่มห้องแต่งตัวยังเงียบอยู่ตอนนี้',
                    )}
                  </p>
                  <p className="text-xs text-slate-400">
                    {tr(
                      language,
                      'Click Ping Squad above or advance to matchday to start conversations with teammates and Coach.',
                      'กดปุ่มทักกลุ่มทีมด้านบน หรือเล่นแมตช์เพื่อเริ่มบทสนทนากับเพื่อนร่วมทีมและโค้ช',
                    )}
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isReplied = Boolean(msg.selectedReplyId);
                  return (
                    <div
                      key={msg.id}
                      className="pixel-panel-dark p-3 space-y-2.5 border border-slate-700/90"
                    >
                      {/* Message Header */}
                      <div className="flex items-start gap-2.5">
                        <div className="pixel-well p-0.5 shrink-0">
                          <PixelPortrait
                            appearance={msg.appearance}
                            kitPrimary={club.primaryColor}
                            kitSecondary={club.secondaryColor}
                            kitAccent={club.accentColor}
                            size={38}
                          />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-bold text-amber-300">
                                {msg.speakerName}
                              </span>
                              <span
                                className={`text-[9px] font-bold px-1.5 py-0.5 border ${getRoleTagStyle(
                                  msg.roleTag,
                                )}`}
                              >
                                {getRoleTagLabel(msg.roleTag, language)}
                              </span>
                              <span className="text-[9px] font-bold px-1.5 py-0.5 bg-slate-900 border border-slate-600 text-sky-200">
                                {getArchetypeLabel(msg.archetype, language)}
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-400 font-bold tabular-nums shrink-0">
                              S{msg.season} W{msg.week}
                            </span>
                          </div>

                          {/* Memory Callback Pill */}
                          {msg.memoryCallbackLabelEn && (
                            <div className="inline-flex items-center gap-1 bg-amber-950/80 border border-amber-400/60 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                              <PixelIcon id="star" size={11} />
                              <span>
                                {tr(
                                  language,
                                  `MEMORY CALLBACK · ${msg.memoryCallbackLabelEn}`,
                                  enforceThaiBilateralSpacing(
                                    `ย้อนรอยเหตุการณ์จริง · ${msg.memoryCallbackLabelTh ?? msg.memoryCallbackLabelEn}`,
                                  ),
                                )}
                              </span>
                            </div>
                          )}

                          {/* NPC Bubble */}
                          <div className="bg-slate-900/95 border border-slate-700 p-2.5 text-xs text-slate-100 leading-relaxed">
                            {tr(language, msg.textEn, msg.textTh)}
                          </div>
                        </div>
                      </div>

                      {/* Interactive Reply Buttons OR Completed Reply + NPC Followup */}
                      {!isReplied && msg.replyOptions && msg.replyOptions.length > 0 ? (
                        <div className="pl-2 sm:pl-11 space-y-1.5">
                          <p className="text-[10px] font-bold text-emerald-300 uppercase">
                            {tr(language, 'Choose Your Reply:', 'เลือกคำตอบของคุณ:')}
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {msg.replyOptions.map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => handleReply(msg.id, opt.id)}
                                className="pixel-btn pixel-btn-slate text-left p-2 space-y-0.5 hover:border-amber-400"
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="text-[11px] font-bold text-amber-200">
                                    {tr(language, opt.labelEn, opt.labelTh)}
                                  </span>
                                  <span className="text-[9px] font-bold text-emerald-300 tabular-nums shrink-0">
                                    {opt.relationshipDelta >= 0
                                      ? `+${opt.relationshipDelta}`
                                      : opt.relationshipDelta}{' '}
                                    {tr(language, 'Bond', 'สนิท')}
                                  </span>
                                </div>
                                <p className="text-[10px] text-slate-300 leading-snug">
                                  &ldquo;{tr(language, opt.replyTextEn, opt.replyTextTh)}&rdquo;
                                </p>
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : isReplied ? (
                        <div className="pl-3 sm:pl-11 space-y-1.5">
                          {/* Player's Reply Bubble (Right-aligned emerald bubble) */}
                          {msg.playerReplyTextEn && (
                            <div className="ml-auto max-w-[92%] bg-emerald-950/90 border border-emerald-400/70 p-2 text-xs text-emerald-100 leading-snug">
                              <span className="text-[10px] font-bold text-emerald-300 block mb-0.5">
                                {player.name}:
                              </span>
                              {tr(
                                language,
                                msg.playerReplyTextEn,
                                msg.playerReplyTextTh ?? msg.playerReplyTextEn,
                              )}
                            </div>
                          )}

                          {/* NPC Follow-Up Reaction Bubble */}
                          {msg.followupTextEn && (
                            <div className="mr-auto max-w-[92%] bg-slate-900 border border-sky-400/50 p-2 text-xs text-sky-100 leading-snug">
                              {tr(
                                language,
                                msg.followupTextEn,
                                msg.followupTextTh ?? msg.followupTextEn,
                              )}
                            </div>
                          )}
                        </div>
                      ) : null}
                    </div>
                  );
                })
              )}
              <div ref={feedEndRef} />
            </>
          )}

          {/* TAB 2: RELATIONSHIPS & ROLE TAGS */}
          {phoneView === 'roster' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {contacts.map((c) => (
                <div
                  key={c.id}
                  className="pixel-panel-dark p-2.5 flex items-center justify-between gap-2.5 border border-slate-700"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PixelPortrait
                      appearance={c.appearance}
                      kitPrimary={c.stillSameClub ? club.primaryColor : '#334155'}
                      kitSecondary={c.stillSameClub ? club.secondaryColor : '#cbd5e1'}
                      kitAccent={c.stillSameClub ? club.accentColor : '#94a3b8'}
                      size={40}
                    />
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs font-bold text-white truncate">{c.name}</p>
                      <div className="flex flex-wrap items-center gap-1">
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.5 border ${getRoleTagStyle(
                            c.roleTag,
                          )}`}
                        >
                          {getRoleTagLabel(c.roleTag, language)}
                        </span>
                        <span className="text-[9px] font-bold px-1.5 py-0.5 bg-slate-900 border border-slate-600 text-sky-200">
                          {getArchetypeLabel(c.archetype, language)}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 truncate">
                        {c.role} ·{' '}
                        {c.stillSameClub
                          ? tr(language, c.clubName, c.clubName)
                          : tr(
                              language,
                              `Former Club (${c.clubName})`,
                              enforceThaiBilateralSpacing(`อดีตทีม (${c.clubName})`),
                            )}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-1 border text-xs font-bold tabular-nums shrink-0 ${getRelationshipBadgeStyle(
                      c.relationship,
                    )}`}
                  >
                    {c.relationship > 0 ? `+${c.relationship}` : c.relationship}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* TAB 3: MEMORY LOG */}
          {phoneView === 'memories' && (
            <div className="space-y-2">
              {memories.length === 0 ? (
                <div className="pixel-panel-dark p-4 text-center text-xs text-slate-400">
                  {tr(
                    language,
                    'No career memories archived yet. Big goals, debuts, comebacks, and locker clashes are saved here automatically.',
                    'ยังไม่มีความทรงจำบันทึกไว้ เหตุการณ์สำคัญอย่างการประเดิมสนาม ประตูสุดสวย และดราม่าห้องแต่งตัวจะถูกบันทึกไว้ที่นี่',
                  )}
                </div>
              ) : (
                memories.map((mem) => (
                  <div
                    key={mem.id}
                    className={`p-2.5 border text-xs space-y-1 ${
                      mem.tone === 'triumph' || mem.tone === 'bond'
                        ? 'bg-emerald-950/45 border-emerald-500/50'
                        : mem.tone === 'rivalry' || mem.tone === 'heartbreak' || mem.tone === 'drama'
                          ? 'bg-rose-950/45 border-rose-500/50'
                          : 'pixel-panel-dark border-slate-700'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                      <span className="font-bold text-amber-300 uppercase">
                        S{mem.season} W{mem.week} · {mem.clubName}
                        {mem.opponentName ? ` vs ${mem.opponentName}` : ''}
                      </span>
                      <span className="text-slate-400 tabular-nums">
                        {tr(language, `Impact ${mem.importance}/10`, enforceThaiBilateralSpacing(`ระดับ ${mem.importance}/10`))}
                      </span>
                    </div>
                    <p className="text-slate-100 leading-snug">
                      {tr(language, mem.summaryEn, mem.summaryTh)}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
