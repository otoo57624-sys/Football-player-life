export type Language = 'th' | 'en';

export type ThaiFont = 'chakra' | 'noto-serif' | 'ibm-plex';

export type Gender = 'male' | 'female';

export type PreferredFoot = 'right' | 'left' | 'both';

export type BodyBuild = 'lean' | 'athletic' | 'stocky' | 'towering';

export type FamilyWealth = 'destitute' | 'working' | 'middle' | 'wealthy';

export type PositionGroup = 'FWD' | 'AM' | 'CM' | 'DM' | 'DEF' | 'GK';

export type PlayerRole =
  | 'ST'
  | 'LW'
  | 'RW'
  | 'CAM'
  | 'CM'
  | 'CDM'
  | 'LB'
  | 'RB'
  | 'CB'
  | 'GK';

export type TacticalStyle =
  | 'gegenpress'
  | 'counter'
  | 'tiki_taka'
  | 'low_block'
  | 'wing_play';

export type MatchMentality = 'defensive' | 'balanced' | 'attacking';

export type MatchWeather = 'clear' | 'sunset' | 'rain' | 'snow' | 'wind' | 'night';

export type DifficultyMode = 'normal' | 'hardcore' | 'legend';

export type GameScreen =
  | 'TITLE'
  | 'CREATE'
  | 'CAREER'
  | 'MATCH'
  | 'ENDING'
  | 'HALL_OF_FAME';

export type AudioPlaybackMode = 'auto' | 'manual';

export type JukeboxLoopMode = 'playlist' | 'single';

export type MusicMood =
  | 'title_anthem'
  | 'hub_upbeat'
  | 'training_drive'
  | 'life_chill'
  | 'match_hype'
  | 'derby_boss'
  | 'triumph_legacy';

export type SettingsState = {
  language: Language;
  thaiFont: ThaiFont;
  uiScale: number; // 50 to 150
  autoFit: boolean;
  bgmVolume: number; // 0 to 1
  sfxVolume: number; // 0 to 1
  bgmMuted: boolean;
  sfxMuted: boolean;
  matchSpeed: 1 | 2 | 3 | 4 | 5;
  reducedMotion?: boolean;
  audioMode?: AudioPlaybackMode;
  jukeboxLoop?: JukeboxLoopMode;
  selectedTrackId?: string;
};

export type PortraitExpression =
  | 'determined'
  | 'confident'
  | 'stoic'
  | 'cheerful'
  | 'fierce'
  | 'exhausted'
  | 'injured'
  | 'happy'
  | 'neutral'
  | 'tense';

export type AppearanceConfig = {
  skinTone: number; // 0..11
  hairStyle: number; // 0..33
  hairColor: number; // 0..41
  facialHair: number; // 0..13
  eyebrowStyle: number; // 0..7
  eyeShape: number; // 0..7
  eyeColor: number; // 0..13
  faceShape?: number; // 0..7
  marking?: number; // 0..9
  accessory?: number; // 0..13
  kitStyle?: number; // 0..7
  hairHighlight?: number; // 0..5
  highlightColor?: number; // 0..41
  expression?: number; // 0..7
  offPitchOutfit?: number; // 0..17
  wristGear?: number; // 0..7
};

export type Attributes = {
  acceleration: number;
  sprintSpeed: number;
  finishing: number;
  shotPower: number;
  longShots: number;
  shortPassing: number;
  vision: number;
  crossing: number;
  dribbling: number;
  ballControl: number;
  tackling: number;
  marking: number;
  heading: number;
  stamina: number;
  strength: number;
  agility: number;
  composure: number;
  workRate: number;
  positioning: number;
  reflexes: number;
  handling: number;
  distribution: number;
};

export type PlaystyleTraitId =
  | 'dead_ball'
  | 'poacher'
  | 'orchestrator'
  | 'box_to_box'
  | 'interceptor'
  | 'box_wall'
  | 'speed_demon'
  | 'flair_wizard';

export type PlaystyleTrait = {
  id: PlaystyleTraitId;
  nameTh: string;
  nameEn: string;
  descTh: string;
  descEn: string;
  icon: PixelIconId;
  requirements: Partial<Record<keyof Attributes, number>>;
};

export type ContinentId =
  | 'europe'
  | 'asia'
  | 'south_america'
  | 'north_america'
  | 'africa'
  | 'oceania';

export type ClubKitPattern =
  | 'solid'
  | 'stripes'
  | 'hoops'
  | 'halved'
  | 'sash'
  | 'band'
  | 'sleeves';

export type ClubCrestShape =
  | 'shield'
  | 'heater'
  | 'diamond'
  | 'circle'
  | 'banner'
  | 'oval'
  | 'wreath'
  | 'crowned';

export type ClubCrestPattern =
  | 'solid'
  | 'split'
  | 'stripes'
  | 'hoops'
  | 'sash'
  | 'chevron'
  | 'cross'
  | 'checkers';

export type ClubCrestSymbol =
  | 'star'
  | 'crown'
  | 'lion'
  | 'eagle'
  | 'wolf'
  | 'dragon'
  | 'ship'
  | 'anchor'
  | 'castle'
  | 'tower'
  | 'cannon'
  | 'tree'
  | 'bolt'
  | 'flame'
  | 'ball'
  | 'cross'
  | 'trident'
  | 'rose'
  | 'phoenix'
  | 'cockerel'
  | 'hammers'
  | 'fox'
  | 'zebra'
  | 'kirin'
  | 'rabbit'
  | 'shark'
  | 'beetle'
  | 'cat'
  | 'trex'
  | 'dolphin'
  | 'crescent'
  | 'bear_tree'
  | 'seahorse'
  | 'bridge'
  | 'none';

export type ClubCrestConfig = {
  shape: ClubCrestShape;
  pattern: ClubCrestPattern;
  symbol: ClubCrestSymbol;
};

export type Nation = {
  id: string;
  nameEn: string;
  nameTh: string;
  code: string;
  continent?: ContinentId;
  regionTier: 1 | 2 | 3 | 4;
  climate: 'temperate' | 'tropical' | 'cold' | 'arid';
  footballCulture: number; // 15..98
  academyInfrastructure: number; // 10..95
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  currencyMultiplier: number;
  namingStyle:
    | 'latin'
    | 'british'
    | 'iberian'
    | 'east_asian'
    | 'thai'
    | 'african'
    | 'nordic'
    | 'germanic'
    | 'dutch'
    | 'turkish'
    | 'arabic';
};

export type BirthTalentRarity = 'common' | 'rare' | 'epic' | 'mythic';

export type BirthTalentEffect = {
  attributeBonuses?: Partial<Record<keyof Attributes, number>>;
  trainingXpMult?: number; // e.g., 1.15
  matchXpMult?: number;
  staminaDrainMult?: number; // e.g., 0.82
  injuryRiskMult?: number; // e.g., 0.6
  bigGameOddsBonus?: number; // e.g., +8
  deadBallOddsBonus?: number; // e.g., +10
  highlightOddsBonus?: number; // flat match highlight odds boost
  lifeEventLuckBonus?: number; // e.g., +8
  wageBonusMult?: number; // e.g., 1.12
  fameMult?: number; // e.g., 1.2
  energyRecoveryBonus?: number; // weekly flat +energy
  potentialBonus?: number; // added to hidden potential ceiling
};

export type BirthTalent = {
  id: string;
  rarity: BirthTalentRarity;
  icon: PixelIconId;
  nameEn: string;
  nameTh: string;
  descEn: string;
  descTh: string;
  effectSummaryEn: string;
  effectSummaryTh: string;
  effects: BirthTalentEffect;
};

export type SignatureMoveCategory =
  | 'SHOOTING'
  | 'DRIBBLING'
  | 'PASSING'
  | 'DEFENDING'
  | 'GOALTENDING';

export type SignatureMoveRarity = 'COMMON' | 'RARE' | 'EPIC' | 'MYTHIC';

export type SignatureMovePositionScope = 'FWD' | 'MID' | 'DEF' | 'GK' | 'ALL';

export type SignatureMoveCutInEffect =
  | 'FLAME_VOLLEY'
  | 'LIGHTNING_DASH'
  | 'GOLDEN_THREAD'
  | 'IRON_WALL'
  | 'METEOR_SAVE';

export type SignatureMoveSfxProfile =
  | 'sig_flame'
  | 'sig_lightning'
  | 'sig_thread'
  | 'sig_wall'
  | 'sig_meteor';

export type SignatureMove = {
  id: string;
  nameTh: string;
  nameEn: string;
  category: SignatureMoveCategory;
  rarity: SignatureMoveRarity;
  compatiblePositions: SignatureMovePositionScope[];
  staminaCost: number;
  cooldownMinutes: number;
  descriptionTh: string;
  descriptionEn: string;
  cutInEffectType: SignatureMoveCutInEffect;
  sfxProfile: SignatureMoveSfxProfile;
  baseAction: HighlightActionType;
  compatibleScenarios: HighlightScenarioType[];
  powerBonus: number; // hidden clutch bonus applied in match resolution
};

export type HighlightSignatureOption = {
  moveId: string;
  nameEn: string;
  nameTh: string;
  category: SignatureMoveCategory;
  rarity: SignatureMoveRarity;
  staminaCost: number;
  cooldownMinutes: number;
  descriptionEn: string;
  descriptionTh: string;
  cutInEffectType: SignatureMoveCutInEffect;
  sfxProfile: SignatureMoveSfxProfile;
  baseAction: HighlightActionType;
  powerBonus: number;
};

export type BirthDestiny = {
  seed: string;
  nationId: string;
  regionTier: 1 | 2 | 3 | 4;
  familyWealth: FamilyWealth;
  familyObligationWeekly: number;
  familyDebtOrSupport: number;
  heightCm: number;
  build: BodyBuild;
  foot: PreferredFoot;
  naturalAffinities: Record<PositionGroup, number>;
  injuryProneness: number; // 10..90
  hiddenPotentialCeiling: number; // 58..99
  gritBonus: number; // 0..12
  startingFunding: number;
  academyAccessBoost: number;
  narrativeTag: 'street_survivor' | 'rural_dreamer' | 'working_grit' | 'academy_heir';
  talents?: string[];
  innateSignatureMoveId?: string;
};

export type SquadRole = 'prospect' | 'rotation' | 'starter' | 'key_star' | 'captain';

export type Contract = {
  clubId: string;
  weeklyWage: number;
  yearsRemaining: number;
  appearanceBonus: number;
  goalBonus: number;
  releaseClause: number;
  squadRole: SquadRole;
  signedSeason: number;
  loyaltySeasons: number;
};

export type Agent = {
  id: string;
  nameEn: string;
  nameTh: string;
  clout: number; // 20..95
  commissionPct: number; // 4..15
  ethicalRating: number; // 15..95
  mediaSpin: number; // 20..95
  specialtyTh: string;
  specialtyEn: string;
  minReputation: number;
};

export type NpcPersonalityArchetype =
  | 'playful_joker'
  | 'quiet_pro'
  | 'fierce_captain'
  | 'cocky_rival'
  | 'supportive_friend';

export type NpcRoleTag =
  | 'best_friend'
  | 'position_rival'
  | 'mentor'
  | 'captain'
  | 'tension'
  | 'teammate'
  | 'coach';

export type AiTeammate = {
  id: string;
  name: string;
  age: number;
  role: PlayerRole;
  ovr: number;
  potential: number;
  relationship: number; // -100..100
  isRival: boolean;
  goalsSeason: number;
  assistsSeason: number;
  appearance: AppearanceConfig;
  archetype?: NpcPersonalityArchetype;
  roleTag?: NpcRoleTag;
};

export type LockerRoomNpcRecord = {
  id: string;
  name: string;
  role: PlayerRole | 'COACH';
  archetype: NpcPersonalityArchetype;
  roleTag: NpcRoleTag;
  relationship: number; // -100..100
  clubId: string;
  clubName: string;
  stillSameClub: boolean;
  isDreamTeamCast?: boolean;
  lastInteractedSeason: number;
  lastInteractedWeek: number;
  appearance: AppearanceConfig;
};

export type CareerMemoryKind =
  | 'debut'
  | 'debut_goal_assist'
  | 'penalty_miss'
  | 'red_card'
  | 'comeback_win'
  | 'benched_rival'
  | 'dressing_room_clash'
  | 'trophy_lift'
  | 'cup_final_loss'
  | 'injury_setback'
  | 'injury_comeback'
  | 'club_transfer'
  | 'hat_trick'
  | 'clean_sheet_hero'
  | 'story_decision';

export type CareerMemory = {
  id: string;
  kind: CareerMemoryKind;
  season: number;
  week: number;
  clubId: string;
  clubName: string;
  opponentClubId?: string;
  opponentName?: string;
  scoreLabel?: string;
  npcId?: string;
  npcName?: string;
  summaryEn: string;
  summaryTh: string;
  tone: 'triumph' | 'heartbreak' | 'rivalry' | 'bond' | 'drama';
  importance: number; // 1..10
};

export type LockerRoomReplyIntent = 'fire_up' | 'stay_humble' | 'back_teammate' | 'clap_back';

export type LockerRoomReplyOption = {
  id: string;
  intent: LockerRoomReplyIntent;
  labelEn: string;
  labelTh: string;
  replyTextEn: string;
  replyTextTh: string;
  followupNpcTextEn: string;
  followupNpcTextTh: string;
  relationshipDelta: number;
  moraleDelta: number;
  chemistryDelta: number;
  managerTrustDelta?: number;
  createsMemorySummaryEn?: string;
  createsMemorySummaryTh?: string;
};

export type LockerRoomMessage = {
  id: string;
  templateId: string;
  season: number;
  week: number;
  context: 'pre_match' | 'post_match' | 'hub';
  speakerId: string;
  speakerName: string;
  speakerRole: PlayerRole | 'COACH';
  archetype: NpcPersonalityArchetype;
  roleTag: NpcRoleTag;
  clubId: string;
  textEn: string;
  textTh: string;
  memoryCallbackId?: string;
  memoryCallbackLabelEn?: string;
  memoryCallbackLabelTh?: string;
  appearance: AppearanceConfig;
  replyOptions?: LockerRoomReplyOption[];
  selectedReplyId?: string;
  playerReplyTextEn?: string;
  playerReplyTextTh?: string;
  followupTextEn?: string;
  followupTextTh?: string;
};

export type LockerRoomState = {
  contacts: LockerRoomNpcRecord[]; // capped at 15 key NPCs
  messages: LockerRoomMessage[]; // rolling recent messages
  shownTemplateIds: string[]; // anti-repetition guard
  unreadCount: number;
  lastThreadContext?: 'pre_match' | 'post_match' | 'hub';
  lastThreadSeasonWeek?: string;
};

export type ScrapbookMomentKind =
  | 'pro_debut'
  | 'first_goal_or_clean_sheet'
  | 'first_major_trophy'
  | 'squad_celebration'
  | 'golden_award'
  | 'injury_comeback'
  | 'farewell_retirement';

export type ScrapbookEntry = {
  id: string;
  milestoneKey: string;
  kind: ScrapbookMomentKind;
  season: number;
  week: number;
  age: number;
  dateLabelEn: string;
  dateLabelTh: string;
  clubId: string;
  clubName: string;
  clubNameTh: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  kitPattern?: ClubKitPattern;
  crest?: ClubCrestConfig;
  opponentName?: string;
  opponentNameTh?: string;
  matchScore?: string;
  captionEn: string;
  captionTh: string;
  featuredTeammateName?: string;
  featuredTeammateAppearance?: AppearanceConfig;
  playerAppearance: AppearanceConfig;
  trophyId?: string;
  awardId?: string;
};

export type FormerClubRecord = {
  clubId: string;
  clubName: string;
  clubNameTh: string;
  nationId: string;
  joinedSeason: number;
  leftSeason: number;
  appearances: number;
  goals: number;
  trophies: number;
  isFirstClub: boolean;
  firstCoachName: string;
  exitTone: 'legend' | 'amicable' | 'rivalry' | 'relegated';
};

export type LostCupFinalRecord = {
  season: number;
  competitionType: CompetitionType;
  competitionNameEn: string;
  competitionNameTh: string;
  opponentClubId: string;
  opponentName: string;
  opponentNameTh: string;
  scoreLabel: string;
};

export type Club = {
  id: string;
  name: string;
  nameTh?: string;
  shortCode: string;
  nationId: string;
  continent?: ContinentId;
  leagueId: string;
  tier: number; // 0 = grassroots/academy, 1 = top division, 2 = div 2, 3 = div 3
  reputation: number; // 10..99
  ambition?: number; // 15..99
  budget: number;
  stadiumName: string;
  stadiumNameTh?: string;
  stadiumCapacity: number;
  tacticalStyle: TacticalStyle;
  managerName: string;
  managerPatience: number; // 20..95
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  kitPattern?: ClubKitPattern;
  crest?: ClubCrestConfig;
  attackRating: number;
  midfieldRating: number;
  defenseRating: number;
  rivalClubId?: string;
};

export type LeagueStandingRow = {
  clubId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
};

export type League = {
  id: string;
  nameEn: string;
  nameTh: string;
  nationId: string;
  continent?: ContinentId;
  tier: number; // 0 = grassroots/youth, 1..3 = pro tiers
  promoteCount?: number;
  relegateCount?: number;
  clubIds: string[];
  standings: LeagueStandingRow[];
};

export type CompetitionType =
  | 'grassroots'
  | 'league'
  | 'domestic_cup'
  | 'league_cup'
  | 'super_cup'
  | 'continental_cup'
  | 'global_club_cup'
  | 'international_qualifier'
  | 'continental_nations_cup'
  | 'world_cup';

export type Fixture = {
  id: string;
  week: number;
  competitionType: CompetitionType;
  competitionNameEn: string;
  competitionNameTh: string;
  trophyId?: string;
  homeClubId: string;
  awayClubId: string;
  played: boolean;
  homeGoals: number;
  awayGoals: number;
  isNationalTeam?: boolean;
  isDerby?: boolean;
};

export type InjuryBodyPart =
  | 'hamstring'
  | 'groin'
  | 'ankle'
  | 'knee'
  | 'calf'
  | 'shoulder'
  | 'head';

export type InjuryCause =
  | 'overtraining'
  | 'reckless_tackle'
  | 'fatigue_match'
  | 'painkiller_relapse';

export type RehabMode = 'conservative' | 'intensive' | 'rush_return';

export type InjuryState = {
  id: string;
  nameEn: string;
  nameTh: string;
  severity: 'minor' | 'moderate' | 'severe';
  weeksRemaining: number;
  usedPainkillers: boolean;
  bodyPart?: InjuryBodyPart;
  cause?: InjuryCause;
  initialWeeks?: number;
  rehabMode?: RehabMode;
  relapseRisk?: number; // 0..100
  sidelinedStudyUsedThisWeek?: boolean;
  rehabChosenThisWeek?: boolean;
  rehabSessionsUsed?: number; // up to 3 per 3-week block
  sidelinedStudySessionsUsed?: number; // up to 3 per 3-week block
};

export type TrainingFocus =
  | 'shooting'
  | 'passing'
  | 'dribbling'
  | 'defending'
  | 'physical'
  | 'goalkeeping'
  | 'tactics'
  | 'video_analysis'
  | 'recovery'
  | 'physio_clinic';

export type LifestyleAsset = {
  id: string;
  category: 'boots' | 'housing' | 'vehicle' | 'staff' | 'investment' | 'charity' | 'pet' | 'rental';
  nameEn: string;
  nameTh: string;
  descEn: string;
  descTh: string;
  cost: number;
  weeklyUpkeep: number;
  weeklyIncome: number;
  recoveryBonus: number;
  moraleBonus: number;
  reputationBonus: number;
  icon: PixelIconId;
};

export type TransferOffer = {
  id: string;
  clubId: string;
  weeklyWage: number;
  years: number;
  appearanceBonus: number;
  goalBonus: number;
  releaseClause: number;
  squadRole: SquadRole;
  isLoan: boolean;
  isRivalClub: boolean;
  expiresWeek: number;
  signingBonus?: number;
  assistBonus?: number;
  cleanSheetBonus?: number;
  clubPrestige?: number;
  tacticalFit?: number;
  continentalCompEn?: string;
  continentalCompTh?: string;
  negotiationRoundsLeft?: number;
  negotiationStatus?: 'open' | 'countered' | 'accepted' | 'walked_away';
  greedMeter?: number;
  initialWage?: number;
  triggerReason?: 'window' | 'hot_streak' | 'release_clause';
};

export type StartingClubOffer = {
  id: string;
  clubId: string;
  nationId: string;
  tier: number;
  reputation: number;
  managerName: string;
  tacticalStyle: TacticalStyle;
  weeklyWage: number;
  signingBonus: number;
  years: number;
  releaseClause: number;
  squadRole: SquadRole;
  tagEn: string;
  tagTh: string;
};

export type ScoutInterestEntry = {
  clubId: string;
  interestScore: number;
  tacticalFit: number;
  scoutStatus: 'monitoring' | 'shortlisted' | 'preparing_bid';
  reasonEn: string;
  reasonTh: string;
};

export type LoyaltyCounterOffer = {
  clubId: string;
  expiresWeek: number;
  weeklyWage: number;
  signingBonus: number;
  years: number;
  squadRole: SquadRole;
  rivalClubId: string;
  reasonEn: string;
  reasonTh: string;
};

export type LifeEventCheckStat =
  | keyof Attributes
  | 'discipline'
  | 'integrity'
  | 'morale'
  | 'fame'
  | 'familyBond'
  | 'managerTrust'
  | 'fanApproval';

export type LifeEventOutcomeTier = 'critical' | 'success' | 'backfire';

export type PendingStoryFollowUp = {
  eventId: string;
  triggerWeek: number;
  triggerSeason: number;
  contextTag?: string;
};

export type LifeEventChoice = {
  id: string;
  labelEn: string;
  labelTh: string;
  resultEn: string;
  resultTh: string;
  stanceEn?: string;
  stanceTh?: string;
  checkStat?: LifeEventCheckStat;
  difficulty?: number;
  riskLevel?: 'low' | 'medium' | 'high';
  criticalEn?: string;
  criticalTh?: string;
  backfireEn?: string;
  backfireTh?: string;
  setsFlag?: string;
  clearFlag?: string;
  triggersFollowUp?: { eventId: string; delayWeeks: number };
  unlockTraitChance?: number;
  effects: {
    money?: number;
    morale?: number;
    energy?: number;
    discipline?: number;
    fame?: number;
    managerTrust?: number;
    fanApproval?: number;
    teammateBond?: number;
    familyBond?: number;
    integrity?: number;
    attributeBoost?: Partial<Record<keyof Attributes, number>>;
    injuryRisk?: number;
    triggerScandal?: boolean;
  };
};

export type LifeEventDomain =
  | 'locker_room'
  | 'rivals_derbies'
  | 'media_buzz'
  | 'sponsors_finances'
  | 'manager_boardroom'
  | 'family_personal'
  | 'injury_rehab'
  | 'international_manager';

export type LifeEventSceneBackdrop =
  | 'training_pitch'
  | 'locker_room'
  | 'press_media'
  | 'stadium_tunnel'
  | 'boardroom_office'
  | 'medical_rehab'
  | 'hometown_night'
  | 'international_stage';

export type SeenEventRecord = {
  count: number;
  lastSeason: number;
  lastWeek: number;
  lastOutcome: LifeEventOutcomeTier;
};

export type LifeEvent = {
  id: string;
  category:
    | 'media'
    | 'locker_room'
    | 'family'
    | 'temptation'
    | 'sponsorship'
    | 'tactics'
    | 'form'
    | 'romance'
    | 'charity'
    | 'rivalry'
    | 'rehab'
    | 'international'
    | 'boardroom'
    | 'manager_era';
  domain?: LifeEventDomain;
  sceneBackdrop?: LifeEventSceneBackdrop;
  oneTimeOnly?: boolean;
  chainId?: string;
  chainStage?: 1 | 2 | 3;
  managerEraOnly?: boolean;
  includeInManagerMode?: boolean;
  titleEn: string;
  titleTh: string;
  bodyEn: string;
  bodyTh: string;
  icon: PixelIconId;
  minAge?: number;
  maxAge?: number;
  minTier?: number;
  maxTier?: number;
  minFame?: number;
  requiredFlag?: string;
  forbiddenFlag?: string;
  clubId?: string;
  stageTag?: 'grassroots' | 'rising' | 'prime' | 'veteran' | 'chain';
  choices: LifeEventChoice[];
};

export type ResolvedLifeEventResult = {
  tier: LifeEventOutcomeTier;
  rollScore: number;
  difficulty: number;
  statValue: number;
  narrativeEn: string;
  narrativeTh: string;
  unlockedTrait?: PlaystyleTraitId;
  unlockedSignatureMoveId?: string;
  teammateName?: string;
  teammateBondDelta?: number;
  attributeDeltas?: Partial<Record<keyof Attributes, number>>;
  resolvedSceneBackdrop?: LifeEventSceneBackdrop;
  deltaSummary: {
    money: number;
    morale: number;
    energy: number;
    discipline: number;
    fame: number;
    managerTrust: number;
    fanApproval: number;
    integrity: number;
    familyBond: number;
    teammateBond?: number;
  };
  player: PlayerState;
  world?: WorldState;
};

export type Achievement = {
  id: string;
  category: 'career' | 'match' | 'trophies' | 'international' | 'life' | 'destiny';
  nameEn: string;
  nameTh: string;
  descEn: string;
  descTh: string;
  icon: PixelIconId;
  unlockedWeek?: number;
  unlockedSeason?: number;
};

export type AwardRecord = {
  season: number;
  age: number;
  awardId: string;
  nameEn: string;
  nameTh: string;
  clubName: string;
};

export type SeasonSummary = {
  season: number;
  age: number;
  clubName: string;
  leagueNameEn: string;
  leagueNameTh: string;
  appearances: number;
  goals: number;
  assists: number;
  cleanSheets: number;
  saves: number;
  avgRating: number;
  leaguePosition: number;
  trophiesWonEn: string[];
  trophiesWonTh: string[];
};

export type HighlightActionType =
  | 'power_shot'
  | 'finesse_shot'
  | 'chip_shot'
  | 'knuckle_free_kick'
  | 'top_corner_curl'
  | 'low_under_wall'
  | 'placed_corner_pen'
  | 'panenka_chip'
  | 'far_post_whip'
  | 'near_post_flick'
  | 'short_corner_play'
  | 'first_time_volley'
  | 'skill_dribble'
  | 'draw_foul'
  | 'layoff_pass'
  | 'dummy_run'
  | 'through_ball'
  | 'switch_flank'
  | 'hold_up'
  | 'long_strike'
  | 'high_press'
  | 'standing_tackle'
  | 'sliding_intercept'
  | 'tactical_foul'
  | 'aerial_clear'
  | 'offside_trap'
  | 'gk_dive_left'
  | 'gk_dive_right'
  | 'gk_rush_out'
  | 'gk_reflex_parry'
  | 'gk_sweeper_clear'
  | 'gk_hold_line_angle'
  | 'gk_command_cbs'
  | 'gk_counter_launch'
  | 'gk_short_build_pass'
  | 'gk_slow_tempo_hold'
  | 'gk_punch_clear'
  | 'gk_claim_catch'
  | 'gk_box_assign'
  | 'gk_read_hips'
  | 'def_sprint_cover'
  | 'def_hold_offside_line'
  | 'def_step_press_early'
  | 'def_jockey_wide'
  | 'def_progressive_pass'
  | 'def_carry_forward'
  | 'def_clear_long'
  | 'def_man_mark_tight'
  | 'def_zonal_clear'
  | 'drop_demand_ball'
  | 'drift_opposite_flank'
  | 'rally_teammates'
  | 'stay_patient_shoulder'
  | 'ice_cold_response'
  | 'fire_back_trash'
  | 'sell_contact_ref'
  | 'channel_pressing'
  | 'calm_teammate'
  | 'demand_urgency'
  | 'argue_referee'
  | 'track_back_defend'
  | 'gamble_counter'
  | 'signal_bench'
  | 'organize_wall'
  | 'bluff_penalty_taker'
  | 'last_ditch_tactical_foul';

export type HighlightOption = {
  action: HighlightActionType;
  labelEn: string;
  labelTh: string;
  descEn: string;
  descTh: string;
  successOdds: number; // 5..95
  riskLevel: 'low' | 'medium' | 'high';
};

export type HighlightScenarioType =
  | 'one_on_one'
  | 'edge_of_box'
  | 'free_kick'
  | 'penalty_kick'
  | 'corner_kick'
  | 'midfield_break'
  | 'wing_cross'
  | 'last_man_defense'
  | 'aerial_corner'
  | 'gk_penalty_faceoff'
  | 'gk_one_on_one'
  | 'gk_sweeper_rush'
  | 'gk_distribution_launch'
  | 'gk_corner_command'
  | 'def_recovery_channel'
  | 'def_tactical_duel'
  | 'def_build_up_press'
  | 'def_set_piece_marking'
  | 'ball_starvation'
  | 'trash_talk_duel'
  | 'referee_controversy'
  | 'tactical_exhaustion'
  | 'gk_wall_command'
  | 'defensive_tactical_foul';

export type OffBallCommand = 'make_run' | 'drop_deep' | 'high_press' | 'hold_conserve';

export type PreMatchInstruction =
  | 'attack_channels'
  | 'control_midfield'
  | 'compact_block'
  | 'target_man_link';

export type HalftimeAdjustment =
  | 'exploit_flanks'
  | 'high_tempo_press'
  | 'counter_compact'
  | 'roam_free';

export type MatchTacticalCue = {
  id: string;
  labelEn: string;
  labelTh: string;
  hintEn: string;
  hintTh: string;
  bonusActions: HighlightActionType[];
  oddsBonus: number;
};

export type MatchScoutingReport = {
  oppStyle: TacticalStyle;
  oppStrength: number;
  keyThreatEn: string;
  keyThreatTh: string;
  weaknessEn: string;
  weaknessTh: string;
  recommendedInstruction: PreMatchInstruction;
};

export type HighlightMoment = {
  id: string;
  minute: number;
  scenario: HighlightScenarioType;
  titleEn: string;
  titleTh: string;
  promptEn: string;
  promptTh: string;
  defenderPressure: number;
  tacticalCue?: MatchTacticalCue;
  options: HighlightOption[];
  signatureOptions?: HighlightSignatureOption[];
};

export type PitchPlayerActionState =
  | 'idle'
  | 'run'
  | 'dribble'
  | 'pass'
  | 'control'
  | 'kick'
  | 'header'
  | 'shoot'
  | 'slide'
  | 'dive'
  | 'crouch'
  | 'catch'
  | 'celebrate';

export type BallEventKind =
  | 'kickoff'
  | 'pass'
  | 'through_ball'
  | 'cross'
  | 'chip'
  | 'dribble'
  | 'shot_power'
  | 'shot_finesse'
  | 'clearance'
  | 'set_piece'
  | 'throw_in'
  | 'corner'
  | 'free_kick'
  | 'goal_kick'
  | 'interception'
  | 'save_deflect'
  | 'post_rebound'
  | 'goal_net';

export type BallPhysicsState = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spin: number;
  fromX: number;
  fromY: number;
  targetX: number;
  targetY: number;
  kind: BallEventKind;
  seq: number;
  durationSec: number;
  elementalFx?: SignatureMoveCutInEffect;
};

export type PitchPlayerEntity = {
  id: string;
  isUser: boolean;
  team: 'home' | 'away';
  role: PlayerRole;
  x: number; // 0..100
  y: number; // 0..100
  targetX: number;
  targetY: number;
  shirtNumber: number;
  facing?: 1 | -1;
  headingX?: number;
  headingY?: number;
  actionState?: PitchPlayerActionState;
};

export type MatchCommentaryLine = {
  id: string;
  minute: number;
  type: 'info' | 'highlight' | 'goal' | 'card' | 'save' | 'injury';
  textEn: string;
  textTh: string;
};

export type MatchOutcomeAnimation = {
  type: 'goal' | 'saved' | 'miss' | 'tackle_won' | 'foul_card' | 'pass_success';
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  timer: number;
  bannerEn: string;
  bannerTh: string;
  actionKind?: 'power' | 'finesse' | 'chip' | 'pass' | 'tackle' | 'save' | 'foul';
  elementalFx?: SignatureMoveCutInEffect;
};

export type HeroicCutInKind = 'player_goal' | 'player_assist' | 'player_save' | 'signature_move';

export type HeroicCutInEvent = {
  id: string;
  kind: HeroicCutInKind;
  minute: number;
  bannerEn: string;
  bannerTh: string;
  subtitleEn: string;
  subtitleTh: string;
  actionLabelEn: string;
  actionLabelTh: string;
  isUserHero: true;
  durationMs?: number;
  cutInEffectType?: SignatureMoveCutInEffect;
  sfxProfile?: SignatureMoveSfxProfile;
  signatureMoveId?: string;
  signatureOutcome?: 'goal' | 'saved' | 'miss' | 'tackle_won' | 'foul_card' | 'pass_success';
  rarity?: SignatureMoveRarity;
};

export type MatchAiTacticalState = {
  mentality: MatchMentality;
  formationLabel: string;
  doubleMarkingUser: boolean;
  subsUsed: number;
  lastAdaptationMinute: number;
  adaptationReasonEn?: string;
  adaptationReasonTh?: string;
};

export type MatchSession = {
  fixture: Fixture;
  isHomeUser: boolean;
  homeClub: Club;
  awayClub: Club;
  weather: MatchWeather;
  minute: number;
  stoppageTime: number;
  phase: 'pre_match' | 'playing' | 'highlight' | 'halftime' | 'fulltime';
  mentality: MatchMentality;
  homeGoals: number;
  awayGoals: number;
  ballX: number;
  ballY: number;
  ballTargetX: number;
  ballTargetY: number;
  ballPhysics?: BallPhysicsState;
  refereeSignal?: 'none' | 'goal' | 'foul' | 'yellow' | 'red' | 'kickoff' | 'offside';
  setPieceType?: 'none' | 'kickoff' | 'throw_in' | 'corner' | 'goal_kick' | 'free_kick';
  goalCelebrationTicks?: number;
  possessionHome: number;
  possessionTeam?: 'home' | 'away';
  carrierId?: string;
  entities: PitchPlayerEntity[];
  playerStamina: number;
  playerRating: number;
  playerGoals: number;
  playerAssists: number;
  playerShots: number;
  playerShotsOnTarget: number;
  playerKeyPasses: number;
  playerTacklesWon: number;
  playerSaves: number;
  yellowCards: number;
  redCarded: boolean;
  distanceKm: number;
  motmName: string;
  managerFeedbackEn: string;
  managerFeedbackTh: string;
  activeHighlight: HighlightMoment | null;
  lastAnimation: MatchOutcomeAnimation | null;
  pendingHeroicCutIn?: HeroicCutInEvent | null;
  commentary: MatchCommentaryLine[];
  highlightsRemaining: number[];
  offBallCommand?: OffBallCommand;
  preMatchInstruction?: PreMatchInstruction;
  halftimeAdjustment?: HalftimeAdjustment;
  scoutingReport?: MatchScoutingReport;
  lastTimingGrade?: 'sweet_spot' | 'good' | 'mistimed';
  lastTimingScore?: number;
  matchMoraleShift?: number;
  teammatePassBoost?: number;
  touchesWithoutBallStreak?: number;
  aiTacticalState?: MatchAiTacticalState;
  psychologicalTagEn?: string;
  psychologicalTagTh?: string;
  // Live 2D Touchline Manager Coaching Mode
  isManagerMatch?: boolean;
  managerFormation?: ManagerFormation;
  managerTacticStyle?: TacticalStyle;
  managerSubsUsed?: number;
  managerMaxSubs?: number;
  momentumHome?: number; // 10..90 live match pressure tug-of-war (50 = balanced)
  activeTouchlineShout?: TouchlineShout;
  touchlineBanner?: { en: string; th: string; minute: number } | null;
  teamTalkType?: TeamTalkType;
  halftimeTalkDone?: boolean;
  managerBench?: ManagerMatchSubCandidate[];
  subbedInIds?: string[];
  activeBanterBubble?: MatchBanterBubble | null;
  difficultyMode?: DifficultyMode;
  rivalInOpponentClub?: {
    rivalId: string;
    rivalName: string;
    rivalOvr: number;
    rivalGoals: number;
  } | null;
  missedPenalty?: boolean;
  comebackWin?: boolean;
  trailedInMatch?: boolean;
  hadLateMiss?: boolean;
  goalAssisterName?: string;
  goalScorerTeammateName?: string;
  signatureMoveCooldowns?: Record<string, number>;
  signatureMovesUsed?: number;
};

export type MatchBanterBubble = {
  id: string;
  speakerName: string;
  roleLabelEn: string;
  roleLabelTh: string;
  textEn: string;
  textTh: string;
  team: 'home' | 'away';
  minute: number;
  tone: 'roast' | 'story' | 'burnout' | 'chaos';
};

export type SquadRivalryState = {
  rivalTeammateId: string;
  rivalName: string;
  rivalRole: PlayerRole;
  rivalOvr: number;
  rivalForm: number;
  playerStartingStatus: 'starting_xi' | 'impact_sub' | 'captain' | 'reserves';
  competitionGap: number;
  summaryEn: string;
  summaryTh: string;
};

export type CareerEndingId =
  | 'one_club_immortal'
  | 'global_mercenary_icon'
  | 'world_cup_hero'
  | 'injury_tragedy'
  | 'controversial_rebel'
  | 'grassroots_inspiration';

export type CareerEnding = {
  id: CareerEndingId;
  titleEn: string;
  titleTh: string;
  epilogueEn: string;
  epilogueTh: string;
  legacyScore: number;
  icon: PixelIconId;
};

export type TrophyCompendiumCategory =
  | 'england'
  | 'europe_domestic'
  | 'asia_thailand'
  | 'americas_africa'
  | 'continental'
  | 'world_nations'
  | 'awards';

export type PixelTrophyDesign =
  | 'crowned_gold_cup'
  | 'silver_gold_amphora'
  | 'fluted_silver_cup'
  | 'ornate_urn'
  | 'three_handled_chalice'
  | 'engraved_shield'
  | 'laurel_gilt_cup'
  | 'royal_goblet'
  | 'scudetto_wings'
  | 'gold_amphora'
  | 'meisterschale_platter'
  | 'pokal_chalice'
  | 'hexagone_ring'
  | 'silver_pitcher'
  | 'lotus_gold_spire'
  | 'teak_silver_cup'
  | 'platter_ring'
  | 'taeguk_winged_cup'
  | 'crescent_spire_cup'
  | 'wreath_globe_cup'
  | 'sun_emblem_cup'
  | 'big_ears_amphora'
  | 'marbled_silver_chalice'
  | 'emerald_conference_cup'
  | 'spiral_flame'
  | 'liberators_figure'
  | 'orbital_world_globe'
  | 'spiral_ribbon_globe'
  | 'lotus_bowl'
  | 'golden_ball'
  | 'golden_boot'
  | 'golden_glove'
  | 'golden_boy'
  | 'manager_laurel'
  | 'retirement_statue';

export type TrophyCompendiumEntry = {
  id: string;
  category: TrophyCompendiumCategory;
  competitionType: CompetitionType | 'individual_award';
  nationId?: string;
  continent?: ContinentId;
  leagueId?: string;
  nameEn: string;
  nameTh: string;
  formatEn: string;
  formatTh: string;
  designDescEn: string;
  designDescTh: string;
  design: PixelTrophyDesign;
  tierWeight: number;
  primaryColor: string;
  secondaryColor: string;
  ribbonColor: string;
};

export type CoachingLicenseTier =
  | 'continental_c'
  | 'continental_b'
  | 'continental_a'
  | 'pro_diploma';

export type ManagerFormation =
  | '4-3-3'
  | '4-2-3-1'
  | '3-5-2'
  | '4-4-2_diamond'
  | '3-4-3'
  | '5-3-2';

export type PressingIntensity = 'low' | 'balanced' | 'high' | 'gegenpress';

export type DefensiveLineHeight = 'deep' | 'medium' | 'high';

export type PassingTempo = 'short' | 'mixed' | 'direct';

export type TeamTalkType =
  | 'inspirational'
  | 'tactical_focus'
  | 'hairdryer'
  | 'calm_encouraging';

export type TouchlineShout =
  | 'push_forward'
  | 'park_the_bus'
  | 'high_press'
  | 'exploit_flanks';

export type ManagerEntryPath = 'ladder_offers' | 'current_club' | 'custom_club';

export type ManagerAttributes = {
  tacticalKnowledge: number;
  manManagement: number;
  youthDevelopment: number;
  attackingCoaching: number;
  defensiveOrganization: number;
  mediaComposure: number;
};

export type ManagerTacticalSetup = {
  formation: ManagerFormation;
  tacticalStyle: TacticalStyle;
  pressingIntensity: PressingIntensity;
  defensiveLine: DefensiveLineHeight;
  passingTempo: PassingTempo;
  keyInstruction: PreMatchInstruction;
};

export type ManagerSquadPlayer = {
  id: string;
  name: string;
  age: number;
  role: PlayerRole;
  ovr: number;
  potential: number;
  stamina: number; // 0..100
  morale: number; // 0..100
  form: number; // 5.0..9.5
  egoLevel: number; // 0..100
  isYouthProspect: boolean;
  injuredWeeks: number;
  startingXI: boolean;
};

export type ManagerMatchSubCandidate = {
  id: string;
  name: string;
  role: PlayerRole;
  ovr: number;
  stamina: number;
};

export type ManagerBoardObjective = {
  type: 'title' | 'continental' | 'top_half' | 'promotion' | 'survival' | 'international_glory';
  targetRank: number;
  summaryEn: string;
  summaryTh: string;
};

export type ManagerJobOffer = {
  id: string;
  clubId: string;
  clubNameEn: string;
  clubNameTh: string;
  nationId: string;
  leagueId: string;
  tier: number;
  isNationalTeam: boolean;
  requiredLicense: CoachingLicenseTier;
  requiredReputation: number;
  weeklySalary: number;
  boardExpectationEn: string;
  boardExpectationTh: string;
  targetRank: number;
};

export type ManagerTrophyRecord = {
  season: number;
  trophyId: string;
  nameEn: string;
  nameTh: string;
  clubName: string;
  type: CompetitionType | 'individual_award';
};

export type ManagerSeasonRecord = {
  season: number;
  clubName: string;
  leagueNameEn: string;
  leagueNameTh: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  leaguePosition: number;
  boardConfidence: number;
  trophiesWonEn: string[];
  trophiesWonTh: string[];
};

export type CustomClubDraft = {
  nameEn: string;
  nameTh: string;
  shortCode: string;
  nationId: string;
  leagueId: string;
  stadiumNameEn: string;
  stadiumNameTh: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  kitPattern: ClubKitPattern;
  crest: ClubCrestConfig;
};

export type ClubFacilityKey = 'stadium' | 'academy' | 'training' | 'scouting' | 'branding';

export type ClubOwnershipUpgrades = {
  stadiumLevel: number; // 1..5
  academyLevel: number; // 1..5
  trainingLevel: number; // 1..5
  scoutingLevel: number; // 1..5
  brandingLevel: number; // 1..5
  clubBudget: number;
  totalInvested: number;
};

export type ManagerModeState = {
  active: boolean;
  clubId: string;
  tacticalStyle: TacticalStyle;
  seasonsManaged: number;
  wins: number;
  draws: number;
  losses: number;
  trophiesWon: number;
  boardConfidence: number;
  entryPath?: ManagerEntryPath;
  licenseTier?: CoachingLicenseTier;
  licenseProgress?: number; // 0..100
  reputation?: number; // 10..99
  managerStats?: ManagerAttributes;
  tactics?: ManagerTacticalSetup;
  squad?: ManagerSquadPlayer[];
  boardObjective?: ManagerBoardObjective;
  jobOffers?: ManagerJobOffer[];
  managedTrophies?: ManagerTrophyRecord[];
  managerAwards?: ManagerTrophyRecord[];
  seasonHistory?: ManagerSeasonRecord[];
  lastTeamTalk?: {
    type: TeamTalkType;
    summaryEn: string;
    summaryTh: string;
  };
  sackedCount?: number;
  customClubCreated?: boolean;
  seasonWins?: number;
  seasonDraws?: number;
  seasonLosses?: number;
  managerMatchWeekIndex?: number;
  ownershipUpgrades?: ClubOwnershipUpgrades;
};

export type OffPitchActivityCategory = 'mastery' | 'social' | 'business' | 'community';

export type OffPitchActivity = {
  id: string;
  category: OffPitchActivityCategory;
  nameEn: string;
  nameTh: string;
  descEn: string;
  descTh: string;
  cost: number;
  apCost: number;
  minAge?: number;
  minFame?: number;
  requiresAbroad?: boolean;
  icon: PixelIconId;
  attributeBoost?: Partial<Record<keyof Attributes, number>>;
  moraleDelta?: number;
  energyDelta?: number;
  disciplineDelta?: number;
  fameDelta?: number;
  familyBondDelta?: number;
  fanApprovalDelta?: number;
  managerTrustDelta?: number;
  integrityDelta?: number;
  teammateChemDelta?: number;
  languageDelta?: number;
  headlineEn: string;
  headlineTh: string;
};

export type SponsorDeal = {
  id: string;
  brandEn: string;
  brandTh: string;
  categoryEn: string;
  categoryTh: string;
  minFame: number;
  minTier?: number;
  weeklyPayout: number;
  signingBonus: number;
  durationWeeks: number;
  fameBonus: number;
  integrityRequired?: number;
  icon: PixelIconId;
};

export type ActiveSponsorContract = {
  dealId: string;
  brandEn: string;
  brandTh: string;
  weeklyPayout: number;
  weeksRemaining: number;
};

export type BusinessVentureCycle = {
  assetId: string;
  lastReturnPct: number;
  lastNetProfit: number;
  cycleStatus: 'boom' | 'steady' | 'dip';
};

export type OffPitchProfile = {
  languageFluency: Record<string, number>;
  teammateChemistryBoost: number;
  mediaSavvy: number;
  activeSponsor: ActiveSponsorContract | null;
  completedActivitiesThisWeek: string[];
  ventureCycles: Record<string, BusinessVentureCycle>;
  lastLifeReportEn?: string;
  lastLifeReportTh?: string;
};

export type WorldAiTransferMove = {
  season: number;
  week: number;
  playerName: string;
  fromClubId: string;
  toClubId: string;
  fee: number;
  headlineEn: string;
  headlineTh: string;
};

export type WorldAiReport = {
  recentMoves: WorldAiTransferMove[];
  lastProcessedWeek: number;
};

export type FinancialPeriodBreakdown = {
  periodKey: string;
  season: number;
  startWeek: number;
  endWeek: number;
  weeksElapsed: number;
  openingBalance: number;
  wageIncome: number;
  bonusIncome: number;
  sponsorIncome: number;
  businessIncome: number;
  rentalIncome: number;
  totalIncome: number;
  livingExpenses: number;
  staffExpenses: number;
  petAndUpkeepExpenses: number;
  taxPaid: number;
  agentCommissionPaid: number;
  totalExpenses: number;
  netCashFlow: number;
  closingBalance: number;
};

export type LegacyBucketListItem = {
  id: string;
  category: 'club' | 'stats' | 'international' | 'individual' | 'wealth' | 'legend';
  nameEn: string;
  nameTh: string;
  descEn: string;
  descTh: string;
  icon: PixelIconId;
  cashReward: number;
  fameReward: number;
  rewardTraitId?: PlaystyleTraitId;
  rewardTrophyId?: string;
  statuePoints: number;
};

export type AiProdigyRival = {
  id: string;
  name: string;
  nationId: string;
  primaryRole: PlayerRole;
  age: number;
  ovr: number;
  potential: number;
  personalityEn: string;
  personalityTh: string;
  preferredFoot: PreferredFoot;
  currentClubId: string;
  transferHistory: { season: number; fromClubId: string; toClubId: string; fee: number }[];
  seasonGoals: number;
  seasonAssists: number;
  seasonApps: number;
  seasonAvgRating: number;
  careerGoals: number;
  careerAssists: number;
  careerApps: number;
  goldenBallWins: number;
  trophiesCount: number;
  form: number;
  injuryWeeksRemaining: number;
  appearance: AppearanceConfig;
  retired?: boolean;
};

export type InternationalCycleStage =
  | 'qualifiers'
  | 'continental_window'
  | 'pre_world_camp'
  | 'world_championship_year';

export type InternationalCycleState = {
  cycleIndex: number;
  yearInCycle: 1 | 2 | 3 | 4;
  stage: InternationalCycleStage;
  stageLabelEn: string;
  stageLabelTh: string;
  callUpStatus: 'not_called' | 'watchlisted' | 'squad_member' | 'key_starter' | 'captain';
  callUpReasonEn: string;
  callUpReasonTh: string;
  worldCupWinnersHistory: {
    season: number;
    winnerNationId: string;
    runnerUpNationId: string;
    goldenBallName: string;
  }[];
  nextWorldCupSeason: number;
  hostNationId: string;
};

export type EraLeaderboardEntry = {
  id: string;
  name: string;
  nationId: string;
  clubId: string;
  clubName: string;
  primaryRole: PlayerRole;
  age: number;
  ovr: number;
  potential: number;
  careerGoals: number;
  careerAssists: number;
  careerApps: number;
  trophiesCount: number;
  nationalCaps: number;
  goldenBallWins: number;
  bestSeasonGoals: number;
  longestScoringStreak: number;
  isPlayer?: boolean;
  isRival?: boolean;
  retired?: boolean;
};

export type TeamOfTheEraEntry = {
  eraIndex: number;
  seasonRangeLabel: string;
  worldChampionNationId: string;
  bestPlayerName: string;
  xi: {
    role: PlayerRole;
    name: string;
    nationId: string;
    clubName: string;
    ovr: number;
    isPlayer?: boolean;
  }[];
};

export type ClubEvolutionSnapshot = {
  clubId: string;
  wealthMomentum: number; // -20..+20
  titlesWon: number;
  promotions: number;
  relegations: number;
  managerName: string;
  tacticalStyle: TacticalStyle;
  managerPatience: number;
  lastManagerChangeSeason: number;
};

export type PlayerState = {
  name: string;
  gender: Gender;
  age: number;
  preferredPosition: PositionGroup;
  primaryRole: PlayerRole;
  appearance: AppearanceConfig;
  birth: BirthDestiny;
  difficultyMode?: DifficultyMode;
  attributes: Attributes;
  equippedTraits: PlaystyleTraitId[];
  unlockedTraits: PlaystyleTraitId[];
  unlockedSignatureMoves?: string[];
  equippedSignatureMoves?: string[];
  ovr: number;
  energy: number; // 0..100
  morale: number; // 0..100
  sharpness: number; // 0..100
  discipline: number; // 0..100
  integrity: number; // 0..100
  fame: number; // 0..100
  fanApproval: number; // 0..100
  managerTrust: number; // 0..100
  familyBond: number; // 0..100
  relationshipStatus: 'single' | 'dating' | 'married';
  money: number;
  careerEarnings: number;
  weeklyLivingCost: number;
  ownedAssetIds: string[];
  agentId: string;
  contract: Contract;
  injury: InjuryState | null;
  longTermWear: number; // 0..100
  weeklyActionsRemaining: number; // Weeks Elapsed x 3 (3/6/9)
  allocatedBlockActions?: number; // 3 | 6 | 9 for current block
  allocatedFreeRests?: number; // 1 | 2 | 3 for current block
  weeklyFreeRestUsed: boolean;
  weeklyPaidPhysioUsed: boolean;
  weeklyFreeRestsUsed?: number; // 0..allocatedFreeRests
  weeklyPaidPhysiosUsed?: number; // 0..3 per block
  attributeXp: Partial<Record<keyof Attributes, number>>;
  attributeWeeksNeglected: Partial<Record<keyof Attributes, number>>;
  potentialCeilingBonus: number; // 0..15 earned via breakthroughs
  bootDurability: number; // 0..100
  nationalTeamCapped: boolean;
  nationalCaps: number;
  nationalGoals: number;
  nationalAssists?: number;
  nationalCaptain: boolean;
  worldCupsPlayed?: number;
  worldCupsWon?: number;
  continentalCupsWon?: number;
  careerAppearances: number;
  careerGoals: number;
  careerAssists: number;
  careerCleanSheets: number;
  careerSaves: number;
  careerMotm: number;
  careerYellows: number;
  careerReds: number;
  seasonAppearances: number;
  seasonGoals: number;
  seasonAssists: number;
  seasonCleanSheets: number;
  seasonSaves: number;
  seasonRatingSum: number;
  seasonMotm: number;
  currentScoringStreak?: number;
  bestScoringStreak?: number;
  bestSeasonGoals?: number;
  pendingPeriodBonus?: number;
  processedPeriodKeys?: string[];
  lastFinancialStatement?: FinancialPeriodBreakdown | null;
  financialHistory?: FinancialPeriodBreakdown[];
  trophiesWon: { season: number; nameEn: string; nameTh: string; type: CompetitionType; trophyId?: string }[];
  awardsWon: AwardRecord[];
  seasonHistory: SeasonSummary[];
  unlockedAchievementIds: Record<string, { season: number; week: number }>;
  legacyBucketList?: Record<string, { season: number; week: number }>;
  retirementStatueTier?: 'bronze' | 'silver' | 'gold' | 'mythic';
  legendBadges?: string[];
  oneClubSeasons: number;
  clubsPlayedCount: number;
  clubCountriesPlayed?: string[];
  captainSeasons?: number;
  scandalsCount: number;
  retired: boolean;
  ending: CareerEnding | null;
  storyFlags?: Record<string, boolean | number | string>;
  pendingFollowUps?: PendingStoryFollowUp[];
  recentMatchRatings?: number[];
  squadRivalry?: SquadRivalryState | null;
  offPitch?: OffPitchProfile;
  comebackPending?: boolean;
  lastCompletedInjuryNameEn?: string;
  lastCompletedInjuryNameTh?: string;
  formerClubs?: FormerClubRecord[];
  lostCupFinals?: LostCupFinalRecord[];
  matchesWithoutGoalOrAssist?: number;
  losingStreak?: number;
  unbeatenStreak?: number;
  careerMemories?: CareerMemory[];
  lockerRoom?: LockerRoomState;
  scrapbook?: ScrapbookEntry[];
  seenPersonalStoryIds?: string[];
  seenEventHistory?: Record<string, SeenEventRecord>;
};

export type WorldState = {
  seed: string;
  season: number;
  week: number; // 1..40 per season
  nations: Nation[];
  leagues: League[];
  clubs: Record<string, Club>;
  teammates: AiTeammate[];
  fixtures: Fixture[];
  transferOffers: TransferOffer[];
  scoutWatchlist?: ScoutInterestEntry[];
  loyaltyCounterOffer?: LoyaltyCounterOffer | null;
  aiReport?: WorldAiReport;
  prodigyRivals?: AiProdigyRival[];
  internationalCycle?: InternationalCycleState;
  worldCohortStars?: EraLeaderboardEntry[];
  teamOfTheEraHistory?: TeamOfTheEraEntry[];
  clubEvolution?: Record<string, ClubEvolutionSnapshot>;
  allTimeLeaderboards?: {
    goals: EraLeaderboardEntry[];
    assists: EraLeaderboardEntry[];
    appearances: EraLeaderboardEntry[];
    trophies: EraLeaderboardEntry[];
    nationalCaps: EraLeaderboardEntry[];
    goldenBalls: EraLeaderboardEntry[];
    bestSingleSeasons: EraLeaderboardEntry[];
  };
  records: {
    mostCareerGoals: { holder: string; value: number; isPlayer: boolean };
    mostCareerAssists: { holder: string; value: number; isPlayer: boolean };
    mostSeasonGoals: { holder: string; value: number; isPlayer: boolean };
    mostNationalCaps: { holder: string; value: number; isPlayer: boolean };
    mostWorldBestAwards: { holder: string; value: number; isPlayer: boolean };
  };
  newsFeed: { id: string; week: number; season: number; textEn: string; textTh: string }[];
};

export type ManagerHallOfFameSummary = {
  seasonsManaged: number;
  wins: number;
  draws: number;
  losses: number;
  managerTrophiesCount: number;
  licenseTier: CoachingLicenseTier;
  reputation: number;
  managedClubName: string;
};

export type HallOfFameEntry = {
  id: string;
  name: string;
  gender: Gender;
  nationId: string;
  primaryRole: PlayerRole;
  difficultyMode?: DifficultyMode;
  peakOvr: number;
  careerAppearances: number;
  careerGoals: number;
  careerAssists: number;
  trophiesCount: number;
  awardsCount: number;
  legacyBucketCount?: number;
  retirementStatueTier?: 'bronze' | 'silver' | 'gold' | 'mythic';
  legendBadges?: string[];
  endingId: CareerEndingId;
  endingTitleEn: string;
  endingTitleTh: string;
  legacyScore: number;
  appearance: AppearanceConfig;
  kitPrimary: string;
  kitSecondary: string;
  inductedDate: string;
  managerRecord?: ManagerHallOfFameSummary;
};

export type SaveSlot = {
  slotId: string;
  updatedAt: string;
  player: PlayerState;
  world: WorldState;
  managerMode: ManagerModeState | null;
};

export type PixelIconId =
  | 'gear'
  | 'ball'
  | 'boot'
  | 'whistle'
  | 'trophy'
  | 'medal'
  | 'plaque'
  | 'kit'
  | 'shield'
  | 'heart'
  | 'medical'
  | 'bandage'
  | 'lightning'
  | 'coin'
  | 'contract'
  | 'mic'
  | 'megaphone'
  | 'calendar'
  | 'dumbbell'
  | 'tactics'
  | 'globe'
  | 'sun'
  | 'sunset'
  | 'rain'
  | 'snow'
  | 'night'
  | 'wind'
  | 'star'
  | 'crown'
  | 'lock'
  | 'unlock'
  | 'home'
  | 'car'
  | 'card_yellow'
  | 'card_red'
  | 'arrow_up'
  | 'arrow_down'
  | 'arrow_left'
  | 'arrow_right'
  | 'sound_on'
  | 'sound_off'
  | 'music'
  | 'play'
  | 'pause'
  | 'fast_forward'
  | 'reroll'
  | 'flag'
  | 'chart'
  | 'user'
  | 'briefcase'
  | 'save'
  | 'folder'
  | 'check'
  | 'close'
  | 'eye'
  | 'target'
  | 'sprint'
  | 'handshake'
  | 'radar'
  | 'book'
  | 'brain'
  | 'coffee'
  | 'building'
  | 'statue'
  | 'paw'
  | 'chat'
  | 'camera'
  | 'flame'
  | 'gloves';
