import { GameRegion, Level, Word, Achievement } from '@/types';

// ============================================
// MOCK WORDS DATABASE
// ============================================

export const MOCK_WORDS: Word[] = [
  // N/L pairs - Northern
  { id: 'w1', text: 'năm', phonetic: '/năm/', region: 'north', pair: 'n-l' },
  { id: 'w2', text: 'lăm', phonetic: '/lăm/', region: 'north', pair: 'n-l' },
  { id: 'w3', text: 'nồi', phonetic: '/nồi/', region: 'north', pair: 'n-l' },
  { id: 'w4', text: 'lồi', phonetic: '/lồi/', region: 'north', pair: 'n-l' },
  { id: 'w5', text: 'nắng', phonetic: '/nắng/', region: 'north', pair: 'n-l' },
  { id: 'w6', text: 'lắng', phonetic: '/lắng/', region: 'north', pair: 'n-l' },
  
  // S/X pairs - Central
  { id: 'w7', text: 'sáng', phonetic: '/sáng/', region: 'central', pair: 's-x' },
  { id: 'w8', text: 'xáng', phonetic: '/xáng/', region: 'central', pair: 's-x' },
  { id: 'w9', text: 'sửa', phonetic: '/sửa/', region: 'central', pair: 's-x' },
  { id: 'w10', text: 'xửa', phonetic: '/xửa/', region: 'central', pair: 's-x' },
  { id: 'w11', text: 'sạch', phonetic: '/sạch/', region: 'central', pair: 's-x' },
  { id: 'w12', text: 'xạch', phonetic: '/xạch/', region: 'central', pair: 's-x' },
  
  // D/GI/R pairs - Southern
  { id: 'w13', text: 'dạ', phonetic: '/dạ/', region: 'south', pair: 'd-gi-r' },
  { id: 'w14', text: 'giạ', phonetic: '/giạ/', region: 'south', pair: 'd-gi-r' },
  { id: 'w15', text: 'rạ', phonetic: '/rạ/', region: 'south', pair: 'd-gi-r' },
  { id: 'w16', text: 'dỗi', phonetic: '/dỗi/', region: 'south', pair: 'd-gi-r' },
  { id: 'w17', text: 'giỗi', phonetic: '/giỗi/', region: 'south', pair: 'd-gi-r' },
  { id: 'w18', text: 'rỗi', phonetic: '/rỗi/', region: 'south', pair: 'd-gi-r' },
];

// ============================================
// MOCK LEVELS
// ============================================

export const MOCK_LEVELS: Level[] = [
  // Northern Region - N/L
  {
    id: 'north-1',
    region: 'north',
    number: 1,
    name: 'Bước đầu với N và L',
    pronunciationPair: 'n-l',
    difficulty: 'easy',
    words: MOCK_WORDS.filter(w => w.pair === 'n-l' && w.region === 'north').slice(0, 3),
    unlocked: true,
    stars: 0,
  },
  {
    id: 'north-2',
    region: 'north',
    number: 2,
    name: 'Luyện tập N/L nâng cao',
    pronunciationPair: 'n-l',
    difficulty: 'medium',
    words: MOCK_WORDS.filter(w => w.pair === 'n-l' && w.region === 'north').slice(3, 5),
    unlocked: false,
    stars: 0,
  },
  {
    id: 'north-3',
    region: 'north',
    number: 3,
    name: 'Thử thách N/L',
    pronunciationPair: 'n-l',
    difficulty: 'hard',
    words: MOCK_WORDS.filter(w => w.pair === 'n-l' && w.region === 'north'),
    unlocked: false,
    stars: 0,
  },
  
  // Central Region - S/X
  {
    id: 'central-1',
    region: 'central',
    number: 1,
    name: 'Bắt đầu với S và X',
    pronunciationPair: 's-x',
    difficulty: 'easy',
    words: MOCK_WORDS.filter(w => w.pair === 's-x' && w.region === 'central').slice(0, 3),
    unlocked: false,
    stars: 0,
  },
  {
    id: 'central-2',
    region: 'central',
    number: 2,
    name: 'Luyện tập S/X',
    pronunciationPair: 's-x',
    difficulty: 'medium',
    words: MOCK_WORDS.filter(w => w.pair === 's-x' && w.region === 'central').slice(3, 5),
    unlocked: false,
    stars: 0,
  },
  
  // Southern Region - D/GI/R
  {
    id: 'south-1',
    region: 'south',
    number: 1,
    name: 'Khám phá D, GI và R',
    pronunciationPair: 'd-gi-r',
    difficulty: 'easy',
    words: MOCK_WORDS.filter(w => w.pair === 'd-gi-r' && w.region === 'south').slice(0, 3),
    unlocked: false,
    stars: 0,
  },
  {
    id: 'south-2',
    region: 'south',
    number: 2,
    name: 'Luyện tập D/GI/R',
    pronunciationPair: 'd-gi-r',
    difficulty: 'medium',
    words: MOCK_WORDS.filter(w => w.pair === 'd-gi-r' && w.region === 'south').slice(3, 6),
    unlocked: false,
    stars: 0,
  },
];

// ============================================
// MOCK REGIONS
// ============================================

export const MOCK_REGIONS: GameRegion[] = [
  {
    id: 'north',
    name: 'Miền Bắc',
    nameEn: 'Giọng Hà Nội & phía Bắc',
    levels: MOCK_LEVELS.filter(l => l.region === 'north'),
    unlocked: true,
  },
  {
    id: 'central',
    name: 'Miền Trung',
    nameEn: 'Giọng Huế, Đà Nẵng & miền Trung',
    levels: MOCK_LEVELS.filter(l => l.region === 'central'),
    unlocked: false,
  },
  {
    id: 'south',
    name: 'Miền Nam',
    nameEn: 'Giọng Sài Gòn & miền Nam',
    levels: MOCK_LEVELS.filter(l => l.region === 'south'),
    unlocked: false,
  },
];

// ============================================
// MOCK ACHIEVEMENTS
// ============================================

export const MOCK_ACHIEVEMENTS: Achievement[] = [
  {
    id: 'ach-1',
    name: 'Bước đầu',
    description: 'Hoàn thành level đầu tiên',
    icon: '🎯',
    category: 'progress',
    unlocked: false,
    progress: 0,
    target: 1,
  },
  {
    id: 'ach-2',
    name: 'Ngôi sao đầu tiên',
    description: 'Đạt 1 sao trong bất kỳ level nào',
    icon: '⭐',
    category: 'accuracy',
    unlocked: false,
    progress: 0,
    target: 1,
  },
  {
    id: 'ach-3',
    name: 'Hoàn hảo',
    description: 'Đạt 3 sao trong một level',
    icon: '🌟',
    category: 'accuracy',
    unlocked: false,
    progress: 0,
    target: 1,
  },
  {
    id: 'ach-4',
    name: 'Kiên trì',
    description: 'Luyện tập 3 ngày liên tiếp',
    icon: '🔥',
    category: 'streak',
    unlocked: false,
    progress: 0,
    target: 3,
  },
  {
    id: 'ach-5',
    name: 'Khám phá',
    description: 'Mở khóa tất cả 3 vùng miền',
    icon: '🗺️',
    category: 'progress',
    unlocked: false,
    progress: 0,
    target: 3,
  },
];

// ============================================
// HELPER FUNCTIONS
// ============================================

export const getLevelById = (levelId: string): Level | undefined => {
  return MOCK_LEVELS.find(l => l.id === levelId);
};

export const getRegionById = (regionId: string): GameRegion | undefined => {
  return MOCK_REGIONS.find(r => r.id === regionId);
};

export const getWordsByLevel = (levelId: string): Word[] => {
  const level = getLevelById(levelId);
  return level?.words || [];
};

export const unlockNextLevel = (currentLevelId: string): Level | null => {
  const currentLevel = getLevelById(currentLevelId);
  if (!currentLevel) return null;
  
  const nextLevel = MOCK_LEVELS.find(
    l => l.region === currentLevel.region && l.number === currentLevel.number + 1
  );
  
  if (nextLevel) {
    nextLevel.unlocked = true;
    return nextLevel;
  }
  
  return null;
};

