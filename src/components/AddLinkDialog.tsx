"use client";

import React, { useEffect, useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { LinkItem } from "@/types/link";
import { ThemeConfig } from "@/types/theme";
import {
  createAddLinkSchema,
  AddLinkFormData,
} from "@/lib/validation/linkSchema";
import { DynamicIcon } from "./DynamicIcon";
import { LinkCard } from "./LinkCard";
import {
  Plus,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";

interface AddLinkDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onAddLink: (link: Omit<LinkItem, "id">) => Promise<void> | void;
  currentTheme?: ThemeConfig;
  existingLinks?: LinkItem[];
}

const PRESET_ICONS = [
  { name: "Globe", label: "웹사이트" },
  { name: "BookOpen", label: "블로그/글" },
  { name: "Briefcase", label: "포트폴리오" },
  { name: "Github", label: "GitHub" },
  { name: "Code", label: "개발/코드" },
  { name: "Package", label: "프로젝트" },
  { name: "Coffee", label: "후원/커피" },
  { name: "Mail", label: "문의/메일" },
  { name: "Sparkles", label: "추천/특집" },
  { name: "Laptop", label: "워크스페이스" },
  { name: "FileText", label: "문서/이력서" },
  { name: "Layers", label: "서비스" },
];

export function AddLinkDialog({
  isOpen,
  onOpenChange,
  onAddLink,
  currentTheme,
  existingLinks = [],
}: AddLinkDialogProps) {
  // 등록된 링크 목록의 URL들을 기반으로 중복 검사가 포함된 Zod 스키마 생성
  const validationSchema = useMemo(() => {
    const urls = existingLinks.map((l) => l.url);
    return createAddLinkSchema(urls);
  }, [existingLinks]);

  // React Hook Form 초기화 (onBlur 시 검증, 입력 시 실시간 재검증)
  const {
    register,
    handleSubmit,
    setValue,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<AddLinkFormData>({
    resolver: zodResolver(validationSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      title: "",
      url: "",
      description: "",
      icon: "Globe",
      isActive: true,
    },
  });

  // 실시간 카드 미리보기 및 글자 수 카운터용 구독
  const watchedValues = useWatch({ control });
  const watchedTitle = watchedValues.title || "";
  const watchedUrl = watchedValues.url || "";
  const watchedDesc = watchedValues.description || "";
  const watchedIcon = watchedValues.icon || "Globe";
  const watchedIsActive = watchedValues.isActive ?? true;

  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [prevOpen, setPrevOpen] = React.useState(isOpen);

  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (!isOpen) {
      setSubmitError(null);
    }
  }

  // 다이얼로그가 닫힐 때 폼 필드 리셋
  useEffect(() => {
    if (!isOpen) {
      reset({
        title: "",
        url: "",
        description: "",
        icon: "Globe",
        isActive: true,
      });
    }
  }, [isOpen, reset]);

  const handleClose = () => {
    reset();
    setSubmitError(null);
    onOpenChange(false);
  };

  const onSubmit = async (data: AddLinkFormData) => {
    setSubmitError(null);
    let finalUrl = data.url.trim();
    if (!/^https?:\/\//i.test(finalUrl) && !finalUrl.startsWith("mailto:")) {
      finalUrl = `https://${finalUrl}`;
    }

    try {
      await onAddLink({
        title: data.title.trim(),
        url: finalUrl,
        description: data.description?.trim() || undefined,
        icon: data.icon,
        isActive: data.isActive,
      });
      handleClose();
    } catch (err: unknown) {
      console.error("링크 추가 실패:", err);
      const errorMessage =
        err instanceof Error ? err.message : "Firestore에 링크를 저장하는 중 오류가 발생했습니다.";
      setSubmitError(errorMessage);
    }
  };

  // 실시간 미리보기용 링크 객체
  const previewLink: LinkItem = {
    id: "preview-temp",
    title: watchedTitle.trim() || "링크 제목 미리보기",
    url: watchedUrl.trim() || "https://example.com",
    description: watchedDesc.trim() || "보조 설명이 여기에 표시됩니다.",
    icon: watchedIcon,
    isActive: watchedIsActive,
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-[480px] p-0 overflow-hidden rounded-[28px] border border-zinc-200/80 bg-white shadow-2xl"
        showCloseButton={true}
      >
        {/* 다이얼로그 헤더 */}
        <div className="border-b border-zinc-100 bg-zinc-50/70 px-6 py-5">
          <DialogHeader className="gap-1.5 text-left">
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-full bg-[#0066cc]/10 text-[#0066cc]">
                <Plus className="size-4 stroke-[2.5]" />
              </span>
              <DialogTitle className="text-[18px] font-semibold tracking-tight text-[#1d1d1f]">
                새 링크 추가
              </DialogTitle>
            </div>
            <DialogDescription className="text-[13px] text-zinc-500">
              프로필 페이지에 노출될 새로운 웹 링크 및 정보를 등록합니다.
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* 폼 본문 (스크롤 영역) */}
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col" noValidate>
          <div className="max-h-[62vh] overflow-y-auto px-6 py-5 space-y-5 text-left">
            {/* 1. 링크 제목 */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="link-title"
                  className="block text-[13px] font-semibold text-zinc-800"
                >
                  링크 제목 <span className="text-[#0066cc]">*</span>
                </label>
                <span
                  className={`text-[11px] ${
                    watchedTitle.length > 50
                      ? "text-red-500 font-semibold"
                      : "text-zinc-400"
                  }`}
                >
                  {watchedTitle.length}/50
                </span>
              </div>
              <input
                id="link-title"
                type="text"
                {...register("title")}
                placeholder="예: ✍️ 기술 블로그 & 엔지니어링 아카이브"
                maxLength={60}
                className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-[14px] text-zinc-900 placeholder:text-zinc-400 outline-none transition-all ${
                  errors.title
                    ? "border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100 ring-1 ring-red-300"
                    : "border-zinc-200 focus:border-[#0066cc] focus:ring-2 focus:ring-[#0066cc]/20"
                }`}
                autoFocus
              />
              {errors.title && (
                <div className="flex items-center gap-1.5 pt-0.5 text-[12px] text-red-500 font-medium animate-in fade-in duration-150">
                  <AlertCircle className="size-3.5 shrink-0" />
                  <span>{errors.title.message}</span>
                </div>
              )}
            </div>

            {/* 2. URL 주소 */}
            <div className="space-y-1.5">
              <label
                htmlFor="link-url"
                className="block text-[13px] font-semibold text-zinc-800"
              >
                URL 주소 <span className="text-[#0066cc]">*</span>
              </label>
              <div className="relative flex items-center">
                <input
                  id="link-url"
                  type="text"
                  {...register("url")}
                  placeholder="velog.io/@username 또는 https://..."
                  className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-[13px] text-zinc-900 placeholder:text-zinc-400 outline-none font-mono transition-all ${
                    errors.url
                      ? "border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100 ring-1 ring-red-300"
                      : "border-zinc-200 focus:border-[#0066cc] focus:ring-2 focus:ring-[#0066cc]/20"
                  }`}
                />
              </div>
              {errors.url ? (
                <div className="flex items-center gap-1.5 pt-0.5 text-[12px] text-red-500 font-medium animate-in fade-in duration-150">
                  <AlertCircle className="size-3.5 shrink-0" />
                  <span>{errors.url.message}</span>
                </div>
              ) : (
                <p className="text-[11px] text-zinc-400">
                  ‘https://’가 생략되어도 자동으로 안전하게 연결됩니다.
                </p>
              )}
            </div>

            {/* 3. 보조 설명 */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="link-desc"
                  className="block text-[13px] font-semibold text-zinc-800"
                >
                  보조 설명 <span className="text-zinc-400 text-xs font-normal">(선택)</span>
                </label>
                <span
                  className={`text-[11px] ${
                    watchedDesc.length > 80
                      ? "text-red-500 font-semibold"
                      : "text-zinc-400"
                  }`}
                >
                  {watchedDesc.length}/80
                </span>
              </div>
              <input
                id="link-desc"
                type="text"
                {...register("description")}
                placeholder="예: Next.js 16과 React 19 웹 성능 최적화 기록"
                maxLength={90}
                className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-[14px] text-zinc-900 placeholder:text-zinc-400 outline-none transition-all ${
                  errors.description
                    ? "border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100 ring-1 ring-red-300"
                    : "border-zinc-200 focus:border-[#0066cc] focus:ring-2 focus:ring-[#0066cc]/20"
                }`}
              />
              {errors.description && (
                <div className="flex items-center gap-1.5 pt-0.5 text-[12px] text-red-500 font-medium animate-in fade-in duration-150">
                  <AlertCircle className="size-3.5 shrink-0" />
                  <span>{errors.description.message}</span>
                </div>
              )}
            </div>

            {/* 4. 아이콘 프리셋 선택 */}
            <div className="space-y-2">
              <label className="block text-[13px] font-semibold text-zinc-800">
                아이콘 선택
              </label>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {PRESET_ICONS.map((iconItem) => {
                  const isSelected = watchedIcon === iconItem.name;
                  return (
                    <button
                      key={iconItem.name}
                      type="button"
                      onClick={() =>
                        setValue("icon", iconItem.name, {
                          shouldValidate: true,
                          shouldDirty: true,
                        })
                      }
                      className={`apple-press-scale flex flex-col items-center justify-center gap-1.5 rounded-xl border p-2 text-center transition-all ${
                        isSelected
                          ? "border-[#0066cc] bg-[#0066cc]/10 text-[#0066cc] shadow-xs font-semibold ring-1 ring-[#0066cc]"
                          : "border-zinc-200/80 bg-white text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50"
                      }`}
                      title={iconItem.label}
                    >
                      <DynamicIcon
                        name={iconItem.name}
                        className={`size-4.5 ${
                          isSelected ? "text-[#0066cc]" : "text-zinc-600"
                        }`}
                      />
                      <span className="text-[10.5px] leading-tight truncate w-full">
                        {iconItem.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5. 활성화 여부 토글 */}
            <div className="flex items-center justify-between rounded-xl border border-zinc-200/80 bg-zinc-50/50 p-3.5">
              <div>
                <span className="block text-[13px] font-semibold text-zinc-800">
                  즉시 활성화하여 프로필에 표시
                </span>
                <span className="block text-[11px] text-zinc-500 mt-0.5">
                  비활성화 시 프로필 화면에는 나타나지 않으며 보관됩니다.
                </span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={watchedIsActive}
                  onChange={(e) =>
                    setValue("isActive", e.target.checked, {
                      shouldDirty: true,
                    })
                  }
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-zinc-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#0066cc]"></div>
              </label>
            </div>

            {/* 6. 실시간 미리보기 카드 */}
            {currentTheme && (
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-zinc-600 flex items-center gap-1.5">
                    <CheckCircle2 className="size-3.5 text-[#0066cc]" /> 실시간 카드 미리보기
                  </span>
                  <span className="text-[11px] text-zinc-400">
                    현재 테마: {currentTheme.name}
                  </span>
                </div>
                <div
                  className={`p-3 rounded-2xl border transition-all ${currentTheme.cardBgClass} ${currentTheme.cardBorderClass}`}
                >
                  <LinkCard link={previewLink} theme={currentTheme} />
                </div>
              </div>
            )}
          </div>

          {/* 에러 메시지 알림 (저장 실패 시) */}
          {submitError && (
            <div className="mx-6 mt-3 flex items-center gap-2 rounded-xl bg-red-50 p-3 text-[12px] font-medium text-red-600 border border-red-200">
              <AlertCircle className="size-4 shrink-0 text-red-500" />
              <span>{submitError}</span>
            </div>
          )}

          {/* 다이얼로그 푸터 버튼 */}
          <div className="flex items-center justify-end gap-2 border-t border-zinc-100 bg-zinc-50/70 px-6 py-4">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="apple-press-scale rounded-full border border-zinc-200 bg-white px-4 py-2 text-[13px] font-medium text-zinc-600 hover:bg-zinc-100 transition-colors disabled:opacity-50"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="apple-press-scale flex items-center gap-1.5 rounded-full bg-[#0066cc] px-5 py-2 text-[13px] font-semibold text-white shadow-sm hover:bg-[#0071e3] transition-colors disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Firestore 저장 중...</span>
                </>
              ) : (
                <>
                  <Plus className="size-3.5 stroke-[2.5]" />
                  <span>링크 추가하기</span>
                </>
              )}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
