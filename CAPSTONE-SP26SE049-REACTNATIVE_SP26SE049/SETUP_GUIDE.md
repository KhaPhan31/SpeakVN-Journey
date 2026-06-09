# 📚 HƯỚNG DẪN SETUP PROJECT - SPEAKVN JOURNEY

## ✅ ĐÃ HOÀN THÀNH

### 1. Cấu trúc thư mục
```
speakvn/
├── app/
│   ├── (auth)/          # Authentication screens
│   │   ├── _layout.tsx
│   │   ├── onboarding.tsx
│   │   ├── login.tsx
│   │   ├── register.tsx
│   │   └── character-creation.tsx
│   ├── (tabs)/          # Main app tabs
│   ├── game/            # Game screens (sẽ tạo tiếp)
│   └── _layout.tsx
├── components/
│   ├── game/            # Game components (sẽ tạo tiếp)
│   └── ui/               # UI components (sẽ tạo tiếp)
├── services/
│   ├── api.ts           # API service với mock
│   ├── audio.ts         # Audio recording service
│   └── storage.ts       # AsyncStorage service
├── store/
│   └── useGameStore.ts  # Zustand state management
├── types/
│   └── index.ts         # TypeScript types
└── utils/
    ├── constants.ts     # App constants
    └── mockData.ts      # Mock data cho development
```

### 2. Dependencies đã cài đặt
- ✅ `expo-av` - Audio recording & playback
- ✅ `@react-native-async-storage/async-storage` - Local storage
- ✅ `zustand` - State management

### 3. Features đã implement
- ✅ Authentication flow (onboarding, login, register, character creation)
- ✅ State management với Zustand
- ✅ Storage service với AsyncStorage
- ✅ Audio service (recording & playback)
- ✅ API service với mock implementation
- ✅ TypeScript types đầy đủ
- ✅ Mock data cho development

---

## 🚀 CÁCH CHẠY PROJECT

### 1. Start development server
```bash
npm start
# hoặc
npx expo start
```

### 2. Chọn platform
- Nhấn `a` cho Android
- Nhấn `i` cho iOS
- Nhấn `w` cho Web
- Quét QR code với Expo Go app

### 3. Test flow hiện tại
1. **Onboarding** → Giới thiệu app
2. **Login/Register** → Tạo tài khoản (mock)
3. **Character Creation** → Chọn avatar & vùng miền
4. **Main App** → (Sẽ tạo tiếp)

---

## 📝 NEXT STEPS - CẦN LÀM TIẾP

### Phase 1 - Tuần này:

#### 1. Update Root Layout (Ưu tiên)
- [ ] Check authentication status
- [ ] Redirect đến auth nếu chưa login
- [ ] Initialize store khi app start

#### 2. Tạo Map Screen
- [ ] Component hiển thị map Việt Nam
- [ ] 3 vùng miền với markers
- [ ] Click vào vùng → chọn level

#### 3. Tạo Level Selection Screen
- [ ] Hiển thị levels của vùng đã chọn
- [ ] Level cards với star rating
- [ ] Lock/unlock logic

#### 4. Tạo UI Components
- [ ] Button component
- [ ] Card component
- [ ] Input component
- [ ] Modal component

#### 5. Update Tab Navigation
- [ ] Home tab
- [ ] Map tab
- [ ] Profile tab
- [ ] Settings tab

---

## 🛠️ CẤU HÌNH CẦN THIẾT

### 1. Environment Variables (nếu cần)
Tạo file `.env`:
```
EXPO_PUBLIC_API_URL=http://localhost:8000
```

### 2. Permissions (app.json)
Đã có sẵn trong Expo, nhưng cần thêm:
- Microphone permission (cho audio recording)
- Storage permission (cho AsyncStorage)

### 3. Fonts (nếu muốn dùng font tiếng Việt)
- Tải font về `assets/fonts/`
- Config trong `app.json`

---

## 🐛 TROUBLESHOOTING

### Lỗi import paths
- Kiểm tra `tsconfig.json` có `"@/*": ["./*"]`
- Restart TypeScript server trong VS Code

### Lỗi audio permissions
- Test trên device thật (không phải simulator)
- Check permissions trong Settings

### Lỗi storage
- AsyncStorage hoạt động tốt trên device
- Web có thể cần polyfill

---

## 📦 DEPENDENCIES SẼ CẦN THÊM SAU

### UI Library (chọn 1)
```bash
npm install nativewind tailwindcss
# hoặc
npm install react-native-paper
```

### Charts (cho dashboard)
```bash
npm install victory-native
```

### Animations (đã có react-native-reanimated)
- Đã có sẵn trong project

---

## 🎯 DEMO CHECKLIST

### Đã có:
- ✅ Project structure
- ✅ Authentication flow
- ✅ State management
- ✅ Services (audio, storage, API)

### Cần làm:
- [ ] Map UI
- [ ] Level selection
- [ ] Game screens
- [ ] AI integration
- [ ] Progress tracking

---

## 📞 SUPPORT

Nếu gặp vấn đề:
1. Check console logs
2. Check Expo documentation
3. Check TypeScript errors
4. Restart dev server

**Chúc bạn code vui vẻ! 🚀**

