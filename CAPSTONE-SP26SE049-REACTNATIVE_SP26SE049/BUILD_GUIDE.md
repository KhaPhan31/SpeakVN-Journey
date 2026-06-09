# 📱 Hướng Dẫn Cấu Hình Backend & Build APK - SpeakVN

Tài liệu này hướng dẫn bạn từng bước cách cập nhật URL Backend mới đã deploy và build ứng dụng React Native thành file APK để cài đặt và chạy thử trên thiết bị Android thật.

---

## 🛠️ Bước 1: Kiểm Tra Cấu Hình URL Backend Mới

Hệ thống đã tự động cập nhật URL Backend mới của bạn (`https://speakvn-backend-670338943429.asia-southeast1.run.app`) vào dự án. 

Vui lòng kiểm tra các file sau để đảm bảo mọi thứ đã chính xác:

1. **File `.env`**:
   Đã được cập nhật để ghi đè biến môi trường API URL:
   ```env
   EXPO_PUBLIC_API_URL=https://speakvn-backend-670338943429.asia-southeast1.run.app/api/v1
   ```

2. **File `utils/constants.ts`**:
   Đã được cập nhật URL fallback mặc định cho build Release/Production:
   ```typescript
   // Default to deployed backend URL for production/release builds
   return 'https://speakvn-backend-670338943429.asia-southeast1.run.app/api/v1';
   ```

3. **File `hooks/useChat.ts` và `app/friends.tsx`**:
   Đã cập nhật WebSocket fallback URL để hỗ trợ tính năng chat thời gian thực:
   ```typescript
   wss://speakvn-backend-670338943429.asia-southeast1.run.app/ws/websocket
   ```

---

## 📦 Bước 2: Build File APK

Có **2 phương pháp** chính để build file APK từ dự án Expo:

### Cách 1: Sử dụng EAS Build (Khuyên dùng - Đơn giản nhất)
*Phương pháp này build trên Cloud của Expo, bạn không cần cài đặt Android Studio, Java JDK hay thiết lập môi trường phức tạp trên máy tính.*

#### 1. Cài đặt EAS CLI (Nếu chưa có)
Mở terminal và chạy lệnh sau để cài đặt công cụ EAS:
```bash
npm install -g eas-cli
```

#### 2. Đăng nhập tài khoản Expo
Nếu chưa có tài khoản, bạn hãy đăng ký miễn phí tại [expo.dev](https://expo.dev). Sau đó đăng nhập bằng lệnh:
```bash
eas login
```

#### 3. Cấu hình dự án (Chỉ chạy lần đầu tiên)
Khởi tạo cấu hình EAS cho dự án của bạn:
```bash
eas build:configure
```
*Chọn platform là **Android** khi được hỏi.*

#### 4. Build file APK
Dự án đã được tạo sẵn cấu hình trong file `eas.json` để build trực tiếp ra file APK thông qua profile `preview`. Chạy lệnh sau để bắt đầu build:
```bash
eas build -p android --profile preview
```

#### 5. Nhận file APK
* Sau khi quá trình build trên Cloud hoàn tất, terminal sẽ hiển thị một **đường link tải xuống** file APK và một **mã QR code**.
* Bạn chỉ cần dùng điện thoại Android quét mã QR này hoặc truy cập đường link để tải file APK về máy và cài đặt.

---

### Cách 2: Tự Build Local (Native Prebuild)
*Phương pháp này build offline trực tiếp trên máy tính của bạn. Yêu cầu máy tính phải cài đặt sẵn **Android Studio (Android SDK)** và **Java Development Kit (JDK 17)**.*

#### 1. Xuất bản thư mục Native Android
Tạo thư mục native `android/` từ cấu hình Expo:
```bash
npx expo prebuild
```

#### 2. Chạy build APK bằng Gradle
Mở terminal tại thư mục gốc của dự án và chạy:

* **Trên Windows (PowerShell / CMD):**
  ```powershell
  cd android
  ./gradlew assembleRelease
  ```
* **Trên macOS / Linux:**
  ```bash
  cd android
  chmod +x gradlew
  ./gradlew assembleRelease
  ```

#### 3. Lấy file APK đã build
Sau khi Gradle hoàn thành build, file APK của bạn sẽ nằm tại đường dẫn:
`android/app/build/outputs/apk/release/app-release.apk`

*Bạn chỉ cần copy file `app-release.apk` này vào điện thoại Android của mình và tiến hành cài đặt.*

---

## ⚠️ Lưu Ý Khi Kiểm Tra Sau Khi Cài Đặt APK

1. **Kết nối Internet**: Hãy chắc chắn điện thoại Android của bạn được kết nối internet để ứng dụng gọi được tới các API đã deploy trên Cloud Run.
2. **Quyền truy cập Micro (Microphone Permission)**: Khi thực hiện các bài thi nói/quiz speaking, hãy cấp quyền ghi âm cho ứng dụng khi có yêu cầu pop-up hiển thị trên điện thoại.
