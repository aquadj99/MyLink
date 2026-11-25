import { z } from "zod";

/**
 * 프로필 수정 폼 유효성 검증용 Zod 스키마
 */
export const profileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "이름(닉네임)을 입력해주세요.")
    .max(40, "이름은 최대 40자까지 입력 가능합니다.")
    .refine((val) => !/<[^>]*>/i.test(val), "HTML 태그는 포함할 수 없습니다."),

  handle: z
    .string()
    .trim()
    .min(1, "핸들(@아이디)을 입력해주세요.")
    .max(30, "핸들은 최대 30자까지 입력 가능합니다.")
    .transform((val) => val.replace(/^@/, ""))
    .refine(
      (val) => /^[a-zA-Z0-9._-]+$/.test(val),
      "영문, 숫자, 밑줄(_), 하이픈(-), 마침표(.)만 사용할 수 있습니다."
    ),

  bio: z
    .string()
    .max(200, "소개글은 최대 200자까지 입력 가능합니다.")
    .optional()
    .or(z.literal("")),

  avatarUrl: z
    .string()
    .trim()
    .refine(
      (val) => {
        if (!val) return true;
        try {
          const url = new URL(val);
          return url.protocol === "http:" || url.protocol === "https:";
        } catch {
          return false;
        }
      },
      "올바른 이미지 웹 주소 형식(http:// 또는 https://)을 입력해주세요."
    )
    .optional()
    .or(z.literal("")),
});

export type ProfileFormData = z.infer<typeof profileSchema>;
