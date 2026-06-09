# 🚀 QUICK START - BẮT ĐẦU NGAY

## 📌 CÁC BƯỚC ĐẦU TIÊN (Tuần này)

### 1. Setup Dependencies Cần Thiết

```bash
# Audio recording
npm install expo-av

# State management (chọn 1)
npm install zustand
# hoặc sử dụng Context API có sẵn

# UI components
npm install nativewind tailwindcss
# hoặc
npm install react-native-paper

# Charts (cho progress dashboard)
npm install victory-native

# Storage
npm install @react-native-async-storage/async-storage
```

### 2. Cấu Trúc Thư Mục Đề Xuất

```
speakvn/
├── app/
│   ├── (auth)/
│   │   ├── login.tsx
│   │   ├── register.tsx
│   │   └── onboarding.tsx
│   ├── (tabs)/
│   │   ├── index.tsx (Home)
│   │   ├── map.tsx
│   │   ├── profile.tsx
│   │   └── settings.tsx
│   ├── game/
│   │   ├── level-select.tsx
│   │   ├── word-challenge.tsx
│   │   ├── sentence-completion.tsx
│   │   └── feedback.tsx
│   └── _layout.tsx
├── components/
│   ├── game/
│   │   ├── MapView.tsx
│   │   ├── LevelCard.tsx
│   │   ├── AudioRecorder.tsx
│   │   └── StarRating.tsx
│   ├── ui/
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   └── Modal.tsx
│   └── ...
├── services/
│   ├── audio.ts
│   ├── api.ts
│   └── storage.ts
├── types/
│   └── index.ts
└── utils/
    └── constants.ts
```

### 3. Screens Ưu Tiên Phát Triển

**Thứ tự ưu tiên:**
1. ✅ **Onboarding** → Giới thiệu game
2. ✅ **Map Screen** → Hiển thị map Việt Nam với levels
3. ✅ **Level Selection** → Chọn level để chơi
4. ✅ **Word Challenge** → Mini-game đầu tiên
5. ✅ **Feedback Screen** → Hiển thị kết quả
6. ✅ **Profile/Dashboard** → Xem progress

### 4. Mock Data Cần Chuẩn Bị

```typescript
// utils/mockData.ts
export const REGIONS = [
  { id: 'north', name: 'Miền Bắc', levels: 5 },
  { id: 'central', name: 'Miền Trung', levels: 5 },
  { id: 'south', name: 'Miền Nam', levels: 5 },
];

export const PRONUNCIATION_PAIRS = [
  { id: 'n-l', name: 'N/L', words: ['năm', 'lăm', 'nồi', 'lồi'] },
  { id: 's-x', name: 'S/X', words: ['sáng', 'xáng', 'sửa', 'xửa'] },
  { id: 'd-gi-r', name: 'D/GI/R', words: ['dạ', 'giạ', 'rạ'] },
];

export const LEVELS = [
  { id: 1, region: 'north', pair: 'n-l', difficulty: 'easy', words: ['năm', 'lăm'] },
  // ... thêm levels
];
```

### 5. Component Đầu Tiên Nên Tạo

**MapView Component** - Component quan trọng nhất:

```typescript
// components/game/MapView.tsx
// - Hiển thị map Việt Nam
// - 3 vùng với markers
// - Click vào vùng → chọn level
// - Progress indicators
```

---

## 🎯 MVP FEATURES (Minimum Viable Product cho Demo)

### Must Have (Bắt buộc):
- [x] Map navigation
- [x] 1 mini-game hoạt động (Word Challenge)
- [x] Audio recording
- [x] AI feedback (dù là mock)
- [x] Progress tracking cơ bản
- [x] UI đẹp, professional

### Nice to Have (Có thì tốt):
- [ ] 2-3 mini-games
- [ ] Achievement system
- [ ] Leaderboard
- [ ] Daily challenges

### Can Skip (Bỏ qua):
- [ ] Admin dashboard
- [ ] Educator portal
- [ ] Web app
- [ ] Offline mode đầy đủ
- [ ] Tất cả 15 levels

---

## 🔧 TECH DECISIONS CẦN QUYẾT ĐỊNH

### 1. State Management
- **Zustand** (đơn giản, nhẹ) ✅ Recommended
- **Context API** (có sẵn, nhưng có thể phức tạp)
- **Redux** (overkill cho demo)

### 2. UI Library
- **NativeWind** (Tailwind cho RN) ✅ Recommended
- **React Native Paper** (Material Design)
- **Custom components** (full control)

### 3. AI Integration
- **Google Speech-to-Text** (nhanh, dễ) ✅ Recommended cho demo
- **Custom Wav2Vec model** (phức tạp hơn, nhưng impressive hơn)

### 4. Backend
- **FastAPI** (Python, dễ) ✅ Recommended
- **Node.js/Express** (nếu team quen JS)
- **Serverless** (Vercel Functions) - cho demo nhỏ

---

## 📱 DEMO FLOW ĐỀ XUẤT

```
1. Splash Screen (2s)
   ↓
2. Onboarding (3 slides)
   ↓
3. Character Creation
   ↓
4. Map Screen → Chọn "Miền Bắc"
   ↓
5. Level Selection → Chọn "Level 1"
   ↓
6. Word Challenge Game
   - Hiển thị từ "Năm"
   - Record pronunciation
   - AI analysis (3-5s)
   - Feedback với 3 sao
   ↓
7. Unlock Level 2
   ↓
8. Dashboard → Xem progress
```

**Tổng thời gian demo:** 5-7 phút

---

## 🐛 COMMON ISSUES & SOLUTIONS

### Audio Recording
- **Issue:** Permission denied
- **Solution:** Check `expo-av` permissions, test trên device thật

### AI API
- **Issue:** API key hoặc rate limit
- **Solution:** Có mock data backup, cache responses

### Performance
- **Issue:** App lag khi có nhiều animations
- **Solution:** Use `react-native-reanimated`, optimize images

---

## 📞 RESOURCES HỮU ÍCH

- [Expo Audio Docs](https://docs.expo.dev/versions/latest/sdk/av/)
- [Google Speech-to-Text](https://cloud.google.com/speech-to-text)
- [React Native Reanimated](https://docs.swmansion.com/react-native-reanimated/)
- [Zustand Docs](https://zustand-demo.pmnd.rs/)

---

**Bắt đầu với Map Screen và Level Selection - đó là foundation của game! 🎮**

