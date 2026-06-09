# 📁 PROJECT STRUCTURE - SPEAKVN JOURNEY

## 🎯 Tổng quan cấu trúc

```
speakvn/
├── 📱 app/                          # Expo Router - File-based routing
│   ├── (auth)/                      # Authentication group
│   │   ├── _layout.tsx              # Auth layout
│   │   ├── onboarding.tsx           # Onboarding screen
│   │   ├── login.tsx                # Login screen
│   │   ├── register.tsx             # Register screen
│   │   └── character-creation.tsx   # Character creation
│   ├── (tabs)/                      # Main app tabs
│   │   ├── _layout.tsx              # Tab layout
│   │   ├── index.tsx                # Home tab
│   │   ├── map.tsx                  # Map tab (sẽ tạo)
│   │   ├── profile.tsx              # Profile tab (sẽ tạo)
│   │   └── settings.tsx             # Settings tab (sẽ tạo)
│   ├── game/                        # Game screens
│   │   ├── level-select.tsx         # Level selection (sẽ tạo)
│   │   ├── word-challenge.tsx       # Word game (sẽ tạo)
│   │   ├── sentence-completion.tsx  # Sentence game (sẽ tạo)
│   │   └── feedback.tsx             # Feedback screen (sẽ tạo)
│   ├── _layout.tsx                  # Root layout
│   └── modal.tsx                    # Modal screen
│
├── 🧩 components/                    # Reusable components
│   ├── game/                        # Game-specific components
│   │   ├── MapView.tsx              # Vietnam map (sẽ tạo)
│   │   ├── LevelCard.tsx            # Level card (sẽ tạo)
│   │   ├── AudioRecorder.tsx        # Audio recorder (sẽ tạo)
│   │   ├── StarRating.tsx           # Star display (sẽ tạo)
│   │   └── ProgressBar.tsx          # Progress bar (sẽ tạo)
│   ├── ui/                          # UI components
│   │   ├── Button.tsx                # ✅ Button component
│   │   ├── Card.tsx                  # ✅ Card component
│   │   ├── Input.tsx                 # Input (sẽ tạo)
│   │   └── Modal.tsx                 # Modal (sẽ tạo)
│   └── ...                          # Other components
│
├── 🔧 services/                     # Business logic & API
│   ├── api.ts                        # ✅ API service (mock)
│   ├── audio.ts                      # ✅ Audio recording service
│   └── storage.ts                    # ✅ AsyncStorage service
│
├── 🗄️ store/                         # State management
│   └── useGameStore.ts               # ✅ Zustand store
│
├── 📝 types/                         # TypeScript definitions
│   └── index.ts                      # ✅ All types & interfaces
│
├── 🛠️ utils/                         # Utilities & helpers
│   ├── constants.ts                  # ✅ App constants
│   └── mockData.ts                   # ✅ Mock data
│
├── 🎨 assets/                        # Static assets
│   ├── images/                       # Images
│   ├── fonts/                        # Fonts (nếu có)
│   └── audio/                        # Audio files (nếu có)
│
├── 📚 hooks/                         # Custom React hooks
│   └── ...                           # Existing hooks
│
├── 📋 constants/                     # Constants
│   └── theme.ts                      # Theme constants
│
└── 📄 Config files
    ├── package.json
    ├── tsconfig.json
    ├── app.json
    └── ...
```

---

## 📂 Chi tiết từng thư mục

### `/app` - Screens (Expo Router)
- **File-based routing**: Mỗi file = 1 route
- **Groups**: `(auth)`, `(tabs)` - không tạo route, chỉ để tổ chức
- **Layouts**: `_layout.tsx` - layout cho group đó

### `/components` - Reusable Components
- **`game/`**: Components dành riêng cho game
- **`ui/`**: Generic UI components (Button, Card, Input...)
- **Các components khác**: Shared components

### `/services` - Business Logic
- **`api.ts`**: API calls, có mock implementation
- **`audio.ts`**: Audio recording & playback
- **`storage.ts`**: AsyncStorage wrapper

### `/store` - State Management
- **Zustand stores**: Global state
- **`useGameStore.ts`**: Main game state (user, progress, current level...)

### `/types` - TypeScript Types
- **Tất cả types/interfaces**: Centralized
- **Export từ `index.ts`**: Dễ import

### `/utils` - Utilities
- **`constants.ts`**: App-wide constants
- **`mockData.ts`**: Mock data cho development

---

## 🔄 Data Flow

```
User Action
    ↓
Component (UI)
    ↓
Service (API/Storage/Audio)
    ↓
Store (State Management)
    ↓
Component Re-render
```

---

## 📦 Import Pattern

```typescript
// Types
import { User, Level } from '@/types';

// Services
import { apiService } from '@/services/api';
import { audioService } from '@/services/audio';
import { storageService } from '@/services/storage';

// Store
import { useGameStore } from '@/store/useGameStore';

// Utils
import { COLORS, REGIONS } from '@/utils/constants';
import { MOCK_LEVELS } from '@/utils/mockData';

// Components
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
```

---

## ✅ Đã hoàn thành

- ✅ Project structure
- ✅ Types & interfaces
- ✅ Services (API, Audio, Storage)
- ✅ State management (Zustand)
- ✅ Authentication flow
- ✅ UI components cơ bản (Button, Card)
- ✅ Mock data

## 🚧 Đang làm / Sẽ làm

- [ ] Map screen & component
- [ ] Level selection screen
- [ ] Game screens (word challenge, sentence completion)
- [ ] More UI components
- [ ] AI integration
- [ ] Progress tracking

---

**Cấu trúc này giúp code dễ maintain và scale! 🚀**

