import type { PublicHomeDto } from "@restaurant-hub/shared";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { apiFetch } from "@/lib/api-client";

export const PUBLIC_HOME_TAG = "public-home";

/**
 * Gọi API một lần rồi dùng chung cho mọi khách trong khoảng 1 phút; sau đó
 * lấy lại ở nền, nên món / chi nhánh sửa trong trang quản lý tự lên landing.
 * Lỗi thì ném ra để không lưu kết quả hỏng vào cache.
 */
async function fetchPublicHome(): Promise<PublicHomeDto> {
  "use cache";
  cacheLife("minutes");
  cacheTag(PUBLIC_HOME_TAG);
  return apiFetch<PublicHomeDto>("/public/home");
}

/**
 * Dữ liệu landing lúc có request (không chốt cứng lúc build, khi API có thể
 * chưa chạy). Trả `null` nếu API lỗi để trang vẫn hiện, chỉ khối dữ liệu báo lỗi.
 * Chỉ gọi từ Server Component.
 */
export async function getPublicHome(): Promise<PublicHomeDto | null> {
  await connection();
  try {
    return await fetchPublicHome();
  } catch {
    return null;
  }
}

/** Số điện thoại dạng `tel:` (bỏ khoảng trắng). */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}
