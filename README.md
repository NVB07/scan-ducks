# AI Animal Counter

Ứng dụng web nhận diện và đếm số lượng động vật trong ảnh (vịt, gà, ngan, ngỗng và nhiều loài khác) bằng **Next.js 16 + Google Gemini Vision API** (không cần chạy Python backend riêng).

- **Không cần backend rời:** Gọi Gemini API an toàn thông qua Next.js Route Handler ([app/api/analyze/route.ts](app/api/analyze/route.ts)).
- **Đếm chính xác không cần tinh chỉnh:** Tận dụng khả năng suy luận đa phương thức của **Gemini 2.5 Flash / 2.5 Pro** với JSON `responseSchema` trả về `box_2d` cho từng cá thể (kể cả cá thể con/bị che khuất).
- **Bảo mật dữ liệu:** Ảnh không được lưu trữ trên máy chủ.
- **Hỗ trợ định dạng ảnh:** JPG, JPEG, PNG, WEBP · Dung lượng tối đa **20 MB**.

---

## Cách cài đặt & chạy

### 1. Cấu hình Gemini API Key

Tạo file `.env.local` từ `.env.example`:

```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
```

*(Hoặc bạn có thể dán trực tiếp API key vào ô **Gemini API Key** trên giao diện web — key chỉ lưu trong `sessionStorage` của phiên làm việc.)*

Lấy API key tại: https://aistudio.google.com/apikey

### 2. Chạy ứng dụng

```powershell
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:3000`.

### 3. Build production

```powershell
npm run build
npm start
```

Triển khai rất đơn giản trên **Vercel / Netlify / Node.js**: chỉ cần thêm biến môi trường `GEMINI_API_KEY`.
