export type BudgetBand = 'under25' | '25-50' | '50-80' | '80plus' | 'unknown';
export type PlayerBand = '2' | '3-4' | '5plus' | 'varies' | 'unknown';
export type AgeBand = 'kids' | 'teens' | 'adults' | 'unknown';
export type ComplexityBand = 'simple' | 'medium' | 'unknown';
export type PlaytimeBand = 'under30' | '30-60' | '60-90' | '90plus' | 'unknown';

export type Vibe =
  | 'party'
  | 'strategic'
  | 'cooperative'
  | 'mystery'
  | 'cozy'
  | 'competitive';

export type Slots = {
  budget: BudgetBand;
  players: PlayerBand;
  playtime: PlaytimeBand;
  age: AgeBand;
  englishRequired: boolean | 'unknown';
  vibes: Vibe[]; // max 2
  keywords: string[]; // freeform themes from user text (max ~5)
  avoidKeywords: string[]; // things to avoid from user text (max ~5)
  complexity: ComplexityBand;
  allowHeavy: boolean;
};

export type ChatState = {
  slots: Slots;
  questionsAsked: number;
  pendingSlot:
    | 'budget'
    | 'players'
    | 'playtime'
    | 'age'
    | 'vibes'
    | 'complexity'
    | null;
  answered: Record<
    'budget' | 'players' | 'playtime' | 'age' | 'vibes' | 'complexity',
    boolean
  >;
};

export type Chip = { label: string; value: string };

export type ChatMeta = {
  nextTurnWillHydrateBgg?: boolean;
};

export type ChatResponse =
  | {
      kind: 'question';
      state: ChatState;
      assistantMessage: string;
      chips: Chip[];
      meta?: ChatMeta;
    }
  | {
      kind: 'recommendations';
      state: ChatState;
      assistantMessage: string;
      recommendations: RecommendationCard[];
      meta?: ChatMeta;
    };

export type CsvGameRow = {
  id: number;
  name: string;
  yearpublished: number | null;
  rank: number | null;
  bayesaverage: number | null;
  average: number | null;
  usersrated: number | null;
  is_expansion: boolean;
  abstracts_rank: number | null;
  cgs_rank: number | null;
  childrensgames_rank: number | null;
  familygames_rank: number | null;
  partygames_rank: number | null;
  strategygames_rank: number | null;
  thematic_rank: number | null;
  wargames_rank: number | null;
};

export type BggGameDetails = {
  id: number;
  name: string;
  yearPublished: number | null;
  imageUrl: string | null;
  thumbnailUrl: string | null;
  minPlayers: number | null;
  maxPlayers: number | null;
  playingTime: number | null;
  minAge: number | null;
  averageWeight: number | null;
  categories: string[];
  mechanics: string[];
};

export type RecommendationCard = {
  id: number;
  title: string;
  year: number | null;
  imageUrl: string | null;
  bestFor: string;
  whyItFits: string[];
  tradeoffs: string[];
  learningCurve: 'Simple' | 'Medium' | 'Heavy' | 'Unknown';
  minPlayers: number | null;
  maxPlayers: number | null;
  playingTime: number | null;
  minAge: number | null;
  averageWeight: number | null;
  amazonItUrl: string;
  bggUrl: string;
};

export const DEFAULT_CHAT_STATE: ChatState = {
  slots: {
    budget: 'unknown',
    players: 'unknown',
    playtime: 'unknown',
    age: 'unknown',
    englishRequired: 'unknown',
    vibes: [],
    keywords: [],
    avoidKeywords: [],
    complexity: 'unknown',
    allowHeavy: false,
  },
  questionsAsked: 0,
  pendingSlot: null,
  answered: {
    budget: false,
    players: false,
    playtime: false,
    age: false,
    vibes: false,
    complexity: false,
  },
};
