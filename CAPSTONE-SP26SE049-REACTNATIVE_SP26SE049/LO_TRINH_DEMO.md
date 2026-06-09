# 🎯 LỘ TRÌNH PHÁT TRIỂN DEMO - SPEAKVN JOURNEY

## 📋 TỔNG QUAN
Lộ trình này được thiết kế để tạo ra một **demo hoàn chỉnh và ấn tượng** trong thời gian ngắn, tập trung vào các tính năng cốt lõi có thể trình diễn hiệu quả.

---

## 🚀 PHASE 1: FOUNDATION & UI CORE (Tuần 1-2)

### Mục tiêu: Xây dựng nền tảng UI/UX và cấu trúc ứng dụng

#### **Sprint 1.1: Setup & Authentication (3-4 ngày)**
- [ ] **Cấu trúc thư mục dự án**
  - Setup folder structure: `app/`, `components/`, `services/`, `utils/`, `types/`
  - Config routing với Expo Router
  - Setup state management (Context API hoặc Zustand)
  
- [ ] **Authentication Flow**
  - Màn hình đăng nhập/đăng ký (mock data)
  - Character creation screen với avatar selection
  - Onboarding flow (giới thiệu game)
  - Lưu user data vào AsyncStorage

#### **Sprint 1.2: Core UI Components (4-5 ngày)**
- [ ] **Design System**
  - Tạo component library: Button, Card, Input, Modal
  - Theme system (light/dark mode)
  - Typography system (fonts tiếng Việt)
  - Color palette theo brand SpeakVN
  
- [ ] **Navigation Structure**
  - Bottom tab navigation (Home, Map, Profile, Settings)
  - Stack navigation cho game flow
  - Header components với back button

#### **Sprint 1.3: Map & Level System (3-4 ngày)**
- [ ] **Vietnam Map UI**
  - Static map component hiển thị 3 vùng (Bắc/Trung/Nam)
  - Level markers trên map (15 levels)
  - Region selection UI
  - Progress indicators (locked/unlocked levels)
  
- [ ] **Level Selection Screen**
  - Level card component
  - Star rating display (1-3 sao)
  - Difficulty indicators
  - Lock/unlock logic

**Deliverable Phase 1:** App có UI hoàn chỉnh, navigation flow, map hiển thị được, chưa cần backend/AI

---

## 🎮 PHASE 2: GAME MECHANICS (Tuần 3-4)

### Mục tiêu: Xây dựng gameplay cơ bản và mini-games

#### **Sprint 2.1: Game Engine Core (4-5 ngày)**
- [ ] **Game State Management**
  - Game session state
  - Score tracking system
  - Timer component
  - Progress tracking
  
- [ ] **Audio Recording**
  - Integrate `expo-av` hoặc `react-native-audio-recorder-player`
  - Record button với visual feedback
  - Audio playback
  - Permission handling (microphone)

#### **Sprint 2.2: Mini-Games (5-6 ngày)**
- [ ] **Word Challenge Game**
  - Display word với pronunciation guide
  - Record button
  - Submit & feedback UI (mock feedback)
  - Star rating display
  
- [ ] **Sentence Completion**
  - Fill-in-the-blank UI
  - Multiple choice options
  - Audio recording for answer
  - Progress bar
  
- [ ] **Conversation Simulation**
  - Chat-like interface
  - AI character avatar (static)
  - Record response
  - Simple feedback

#### **Sprint 2.3: Feedback & Scoring (3-4 ngày)**
- [ ] **Visual Feedback System**
  - Success/Error animations
  - Star rating animation
  - Progress bar animations
  - Celebration effects
  
- [ ] **Scoring System**
  - Score calculation logic (mock)
  - High score tracking
  - Level completion logic
  - Unlock next level

**Deliverable Phase 2:** Game có thể chơi được với mock feedback, audio recording hoạt động

---

## 🤖 PHASE 3: AI INTEGRATION (Tuần 5-6)

### Mục tiêu: Tích hợp AI pronunciation detection (MVP version)

#### **Sprint 3.1: AI Service Setup (3-4 ngày)**
- [ ] **Backend API Structure**
  - Setup FastAPI/Express backend (local hoặc cloud)
  - Audio upload endpoint
  - Pronunciation analysis endpoint
  - Error handling & retry logic
  
- [ ] **Audio Processing**
  - Audio format conversion (WAV/MP3)
  - Audio compression
  - Preprocessing pipeline

#### **Sprint 3.2: AI Model Integration (5-6 ngày)**
- [ ] **Option A: Cloud API (Nhanh hơn cho demo)**
  - Integrate Google Speech-to-Text API
  - Vietnamese language model
  - Phoneme extraction
  - Simple pronunciation scoring
  
- [ ] **Option B: Custom Model (Nếu có thời gian)**
  - Load pre-trained Wav2Vec 2.0 model
  - Inference pipeline
  - Phoneme classification
  - Regional accent detection (basic)

#### **Sprint 3.3: Real-time Feedback (3-4 ngày)**
- [ ] **Pronunciation Analysis**
  - Compare user pronunciation với target
  - Detect N/L, S/X, D/GI/R confusion
  - Tone accuracy (basic)
  - Generate feedback messages
  
- [ ] **Visual Feedback Enhancement**
  - Phonetic guide với mouth position (static images)
  - Error highlighting
  - Improvement suggestions
  - Real-time score update

**Deliverable Phase 3:** AI hoạt động, có thể phân tích pronunciation và đưa feedback thực tế

---

## 📊 PHASE 4: GAMIFICATION & POLISH (Tuần 7-8)

### Mục tiêu: Thêm tính năng gamification và polish UI/UX

#### **Sprint 4.1: Achievement System (3-4 ngày)**
- [ ] **Badges & Achievements**
  - Achievement list UI
  - Badge unlock animations
  - Progress tracking
  - 20-30 badges cơ bản (không cần 50+ cho demo)
  
- [ ] **Daily Challenges**
  - Daily challenge card
  - Streak counter
  - Reward system

#### **Sprint 4.2: Progress & Analytics (3-4 ngày)**
- [ ] **Progress Dashboard**
  - Statistics screen
  - Progress charts (Chart.js hoặc Victory Native)
  - Error pattern visualization (heat map đơn giản)
  - Learning path visualization
  
- [ ] **Personalized Recommendations**
  - Suggested words based on errors
  - Difficulty adjustment logic
  - Practice recommendations

#### **Sprint 4.3: Social Features (Basic) (3-4 ngày)**
- [ ] **Leaderboard**
  - Regional leaderboard UI
  - Score ranking
  - User profiles (basic)
  
- [ ] **Friend System (Optional cho demo)**
  - Friend list UI
  - Basic friend requests

#### **Sprint 4.4: Polish & Optimization (3-4 ngày)**
- [ ] **UI/UX Polish**
  - Smooth animations
  - Loading states
  - Error handling UI
  - Empty states
  
- [ ] **Performance**
  - Image optimization
  - Code splitting
  - Lazy loading
  - Audio caching

**Deliverable Phase 4:** App hoàn chỉnh với gamification, sẵn sàng demo

---

## 🎯 DEMO SCRIPT - KỊCH BẢN TRÌNH DIỄN

### **Phần 1: Giới thiệu (2 phút)**
1. Mở app → Onboarding screen
2. Character creation → Chọn avatar
3. Giới thiệu concept: "Hành trình từ Bắc vào Nam, rèn luyện phát âm"

### **Phần 2: Gameplay Core (5 phút)**
1. **Map Navigation**
   - Hiển thị map Việt Nam với 3 vùng
   - Chọn vùng miền Bắc → Level 1
   
2. **Word Challenge Demo**
   - Hiển thị từ "Năm" (target: phân biệt N/L)
   - Record pronunciation
   - AI phân tích → Feedback real-time
   - Hiển thị 3 sao nếu đúng
   
3. **Sentence Completion**
   - Câu có chỗ trống
   - Record câu hoàn chỉnh
   - Feedback & unlock level tiếp theo

### **Phần 3: AI Features (3 phút)**
1. **Pronunciation Analysis**
   - Demo với lỗi N/L confusion
   - Visual feedback với mouth position
   - Improvement suggestions
   
2. **Progress Tracking**
   - Dashboard hiển thị progress
   - Error pattern heat map
   - Achievement badges

### **Phần 4: Advanced Features (2 phút)**
1. Leaderboard
2. Daily challenge
3. Adaptive difficulty (nếu có thời gian)

---

## 🛠️ TECH STACK ĐỀ XUẤT CHO DEMO

### **Frontend (Mobile)**
- ✅ **Expo/React Native** (đã có)
- **State Management:** Zustand hoặc Context API
- **UI Library:** NativeWind (Tailwind cho RN) hoặc React Native Paper
- **Audio:** `expo-av`, `react-native-audio-recorder-player`
- **Charts:** `victory-native` hoặc `react-native-chart-kit`
- **Animations:** `react-native-reanimated` (đã có)

### **Backend (MVP)**
- **Framework:** FastAPI (Python) - dễ setup, nhanh
- **Database:** PostgreSQL (hoặc SQLite cho demo local)
- **Cache:** Redis (optional cho demo)
- **File Storage:** Local storage hoặc Firebase Storage

### **AI/ML (Demo)**
- **Option 1 (Nhanh):** Google Cloud Speech-to-Text API
- **Option 2 (Custom):** Wav2Vec 2.0 fine-tuned model
- **Audio Processing:** librosa, ffmpeg
- **Deployment:** Hugging Face Spaces hoặc local inference

### **Deployment**
- **Mobile:** Expo EAS Build
- **Backend:** Railway, Render, hoặc Vercel (serverless)
- **Database:** Supabase hoặc Neon (PostgreSQL)

---

## ⚠️ LƯU Ý QUAN TRỌNG CHO DEMO

### **Ưu tiên cho Demo:**
1. ✅ **UI/UX đẹp và mượt mà** - Ấn tượng đầu tiên
2. ✅ **AI feedback hoạt động** - Core feature
3. ✅ **Gameplay flow hoàn chỉnh** - Có thể chơi end-to-end
4. ✅ **1-2 mini-games hoàn chỉnh** - Không cần tất cả
5. ✅ **Progress tracking** - Thấy được sự tiến bộ

### **Có thể bỏ qua cho Demo:**
- ❌ Admin Dashboard (không cần demo)
- ❌ Educator Portal (không cần demo)
- ❌ Tất cả 15 levels (chỉ cần 3-5 levels)
- ❌ 50+ badges (chỉ cần 10-15 badges)
- ❌ Offline mode đầy đủ
- ❌ Web app (tập trung mobile)

### **Mock Data Strategy:**
- Sử dụng mock data cho:
  - User progress (local storage)
  - Leaderboard (static data)
  - Achievements (pre-unlocked một số)
- Real data cho:
  - Audio recording
  - AI pronunciation analysis
  - Score calculation

---

## 📅 TIMELINE TỔNG QUAN

| Phase | Thời gian | Deliverable |
|-------|-----------|-------------|
| **Phase 1** | Tuần 1-2 | UI/UX hoàn chỉnh, Map, Navigation |
| **Phase 2** | Tuần 3-4 | Gameplay, Mini-games, Audio recording |
| **Phase 3** | Tuần 5-6 | AI integration, Real feedback |
| **Phase 4** | Tuần 7-8 | Gamification, Polish, Testing |

**Tổng thời gian:** 8 tuần (có thể rút xuống 6 tuần nếu tập trung vào core features)

---

## 🎬 NEXT STEPS - BẮT ĐẦU NGAY

### **Tuần này nên làm:**
1. ✅ Setup project structure
2. ✅ Design system & theme
3. ✅ Authentication flow (mock)
4. ✅ Map UI component
5. ✅ Level selection screen

### **Công việc song song:**
- Research AI APIs (Google Speech-to-Text)
- Design mockups cho các screens
- Prepare audio samples cho testing
- Setup backend repository (nếu chưa có)

---

## 📝 CHECKLIST TRƯỚC KHI DEMO

- [ ] App chạy mượt, không crash
- [ ] Audio recording hoạt động ổn định
- [ ] AI feedback có độ chính xác hợp lý (>70%)
- [ ] UI/UX đẹp, professional
- [ ] Có ít nhất 3 levels hoàn chỉnh
- [ ] Progress tracking hoạt động
- [ ] Demo script đã practice
- [ ] Backup plan nếu AI API fail
- [ ] Screenshots/video demo sẵn sàng

---

**Chúc bạn thành công với dự án! 🚀**

