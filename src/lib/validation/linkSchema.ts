import { z } from "zod";

/**
 * 신규 링크 추가용 Zod 유효성 검증 스키마 생성 팩토리
 * @param existingUrls 이미 등록된 링크의 URL 목록 (중복 검사용)
 */
export const createAddLinkSchema = (existingUrls: string[] = []) =>
  z.object({
    title: z
      .string()
      .trim()
      .min(1, "링크 제목을 입력해주세요.")
      .min(2, "제목은 최소 2자 이상 입력해주세요.")
      .max(50, "제목은 최대 50자까지 입력 가능합니다.")
      .refine((val) => !/<[^>]*>/i.test(val), "HTML 태그는 포함할 수 없습니다."),

    url: z
      .string()
      .trim()
      .min(1, "URL 주소를 입력해주세요.")
      .refine((val) => !/\s/.test(val), "URL 주소에는 공백이 들어갈 수 없습니다.")
      .refine(
        (val) => !/^(javascript|data|vbscript|file):/i.test(val.trim()),
        "보안상 허용되지 않는 URL 형식입니다."
      )
      .refine((val) => {
        const withProto =
          !/^https?:\/\//i.test(val) && !val.startsWith("mailto:")
            ? `https://${val}`
            : val;

        if (withProto.startsWith("mailto:")) {
          return /^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(withProto);
        }

        try {
          const parsed = new URL(withProto);
          return (
            (parsed.protocol === "http:" || parsed.protocol === "https:") &&
            parsed.hostname.includes(".") &&
            parsed.hostname.length >= 3
          );
        } catch {
          return false;
        }
      }, "올바른 웹 주소 형식(예: https://example.com)을 입력해주세요.")
      .refine((val) => {
        const withProto =
          !/^https?:\/\//i.test(val) && !val.startsWith("mailto:")
            ? `https://${val}`
            : val;
        const normalized = withProto.replace(/\/$/, "").toLowerCase();
        return !existingUrls.some(
          (u) => u.replace(/\/$/, "").toLowerCase() === normalized
        );
      }, "이미 등록되어 있는 URL 주소입니다."),

    description: z
      .string()
      .trim()
      .max(80, "보조 설명은 최대 80자까지 입력 가능합니다.")
      .optional()
      .or(z.literal("")),

    icon: z.string().min(1, "아이콘을 선택해주세요."),
    isActive: z.boolean(),
  });

export type AddLinkFormData = z.infer<ReturnType<typeof createAddLinkSchema>>;

/**
 * 링크 수정용 Zod 유효성 검증 스키마 생성 팩토리
 * @param existingUrls 이미 등록된 링크의 URL 목록 (중복 검사용)
 * @param currentUrl 현재 수정 중인 링크의 URL (중복 검사에서 제외)
 */
export const createEditLinkSchema = (existingUrls: string[] = [], currentUrl: string = "") => {
  const normalizedCurrent = currentUrl.replace(/\/$/, "").toLowerCase();
  const filteredUrls = existingUrls.filter(
    (u) => u.replace(/\/$/, "").toLowerCase() !== normalizedCurrent
  );
  return createAddLinkSchema(filteredUrls);
};

export type EditLinkFormData = z.infer<ReturnType<typeof createEditLinkSchema>>;
