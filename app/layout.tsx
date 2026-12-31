import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
    title: "Animal Counter — Nhận diện & Đếm động vật chính xác",
    description:
        "Ứng dụng web sử dụng Computer Vision (YOLO-World v2, YOLO11, SAHI tiled inference) để nhận diện, đánh dấu và đếm số lượng vịt, gà, ngan, ngỗng và nhiều loài động vật khác.",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="vi">
            <body className="min-h-screen antialiased">{children}</body>
        </html>
    );
}
