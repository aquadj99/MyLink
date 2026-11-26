"use client";

import React, { useEffect, useState, useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { UserProfile, SocialLink, SocialPlatform } from "@/types/link";
import { profileSchema, ProfileFormData } from "@/lib/validation/profileSchema";
import {
  User,
  Sparkles,
  Camera,
  Check,
  AlertCircle,
  Loader2,
  Globe,
  Mail,
  CheckCircle2,
  Image as ImageIcon,
  Share2,
  Lock,
} from "lucide-react";

interface EditProfileDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  profile: UserProfile;
  socialLinks?: SocialLink[];
  onSaveProfile: (
    updatedProfile: UserProfile,
    updatedSocialLinks?: SocialLink[]
  ) => Promise<void>;
  userPhotoUrl?: string | null;
}

export const PRESET_AVATARS = [
  {
    name: "미소 (기본)",
    url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&h=300&fit=crop&crop=faces&q=80",
  },
  {
    name: "스마트",
    url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=300&fit=crop&crop=faces&q=80",
  },
  {
    name: "크리에이터",
    url: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300&h=300&fit=crop&crop=faces&q=80",
  },
  {
    name: "테크",
    url: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=300&h=300&fit=crop&crop=faces&q=80",
  },
  {
    name: "디자이너",
    url: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=300&h=300&fit=crop&crop=faces&q=80",
  },
  {
    name: "미니멀",
    url: "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=300&h=300&fit=crop&crop=faces&q=80",
  },
];

const SOCIAL_CONFIG: Array<{
  platform: SocialPlatform;
  label: string;
  placeholder: string;
  icon: string;
}> = [
  { platform: "github", label: "GitHub", placeholder: "https://github.com/아이디", icon: "github" },
  { platform: "instagram", label: "Instagram", placeholder: "https://instagram.com/아이디", icon: "instagram" },
  { platform: "youtube", label: "YouTube", placeholder: "https://youtube.com/@채널", icon: "youtube" },
  { platform: "twitter", label: "X (Twitter)", placeholder: "https://x.com/아이디", icon: "twitter" },
  { platform: "email", label: "이메일", placeholder: "mailto:your@email.com 또는 your@email.com", icon: "email" },
  { platform: "website", label: "웹사이트 / 블로그", placeholder: "https://yourwebsite.com", icon: "website" },
];

export function EditProfileDialog({
  isOpen,
  onOpenChange,
  profile,
  socialLinks = [],
  onSaveProfile,
  userPhotoUrl,
}: EditProfileDialogProps) {
  const [activeTab, setActiveTab] = useState<"profile" | "social">("profile");
  const [submitError, setSubmitError] = useState<string | null>(null);

  // 소셜 링크 입력 상태 관리
  const [socialInputs, setSocialInputs] = useState<Record<SocialPlatform, string>>({
    github: "",
    instagram: "",
    youtube: "",
    twitter: "",
    email: "",
    website: "",
  });

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      displayName: profile.displayName || "",
      handle: (profile.handle || "").replace(/^@/, ""),
      bio: profile.bio || "",
      avatarUrl: profile.avatarUrl || "",
    },
  });

  // 다이얼로그 열릴 때 초기 데이터 로드
  useEffect(() => {
    if (isOpen) {
      reset({
        displayName: profile.displayName || "",
        handle: (profile.handle || "").replace(/^@/, ""),
        bio: profile.bio || "",
        avatarUrl: profile.avatarUrl || "",
      });

      const initialSocials: Record<SocialPlatform, string> = {
        github: "",
        instagram: "",
        youtube: "",
        twitter: "",
        email: "",
        website: "",
      };

      socialLinks.forEach((link) => {
        const plat = link.platform.toLowerCase() as SocialPlatform;
        if (initialSocials[plat] !== undefined) {
          initialSocials[plat] = link.url;
        }
      });

      setSocialInputs(initialSocials);
      setSubmitError(null);
      setActiveTab("profile");
    }
  }, [isOpen, profile, socialLinks, reset]);

  // 실시간 폼 감시 (미리보기 반영용)
  const watchedName = useWatch({ control, name: "displayName" }) || "";
  const watchedHandle = useWatch({ control, name: "handle" }) || "";
  const watchedBio = useWatch({ control, name: "bio" }) || "";
  const watchedAvatarUrl = useWatch({ control, name: "avatarUrl" }) || "";

  // 초기 소셜 링크 맵 구성
  const initialSocialMap = useMemo(() => {
    const map: Record<SocialPlatform, string> = {
      github: "",
      instagram: "",
      youtube: "",
      twitter: "",
      email: "",
      website: "",
    };
    socialLinks.forEach((link) => {
      const plat = link.platform.toLowerCase() as SocialPlatform;
      if (map[plat] !== undefined) {
        map[plat] = link.url;
      }
    });
    return map;
  }, [socialLinks]);

  // 변경 사항 발생 여부 판별 (핸들, 소개글, 아바타, 소셜 링크 비교 - displayName은 수정 불가)
  const isProfileChanged = useMemo(() => {
    const origHandle = (profile.handle || "").replace(/^@/, "").trim();
    const origBio = (profile.bio || "").trim();
    const origAvatar = (profile.avatarUrl || "").trim();

    const currHandle = watchedHandle.replace(/^@/, "").trim();
    const currBio = watchedBio.trim();
    const currAvatar = watchedAvatarUrl.trim();

    return (
      origHandle !== currHandle ||
      origBio !== currBio ||
      origAvatar !== currAvatar
    );
  }, [profile, watchedHandle, watchedBio, watchedAvatarUrl]);

  const isSocialChanged = useMemo(() => {
    const platforms: SocialPlatform[] = [
      "github",
      "instagram",
      "youtube",
      "twitter",
      "email",
      "website",
    ];

    return platforms.some((plat) => {
      const origVal = (initialSocialMap[plat] || "").trim();
      const currVal = (socialInputs[plat] || "").trim();
      return origVal !== currVal;
    });
  }, [initialSocialMap, socialInputs]);

  const hasChanges = isProfileChanged || isSocialChanged;

  const handleClose = () => {
    reset();
    setSubmitError(null);
    onOpenChange(false);
  };

  const handleSocialChange = (platform: SocialPlatform, value: string) => {
    setSocialInputs((prev) => ({
      ...prev,
      [platform]: value,
    }));
  };

  const onSubmit = async (data: ProfileFormData) => {
    setSubmitError(null);

    // 변경된 사항이 없으면 업데이트하지 않고 모달 닫기
    if (!hasChanges) {
      handleClose();
      return;
    }

    try {
      // 1. 소셜 링크 정리 (입력된 항목만 필터링)
      const updatedSocialList: SocialLink[] = [];
      Object.entries(socialInputs).forEach(([platform, url]) => {
        const trimmed = url.trim();
        if (trimmed) {
          let finalUrl = trimmed;
          if (platform === "email" && !finalUrl.startsWith("mailto:") && finalUrl.includes("@")) {
            finalUrl = `mailto:${finalUrl}`;
          } else if (!/^https?:\/\//i.test(finalUrl) && !finalUrl.startsWith("mailto:")) {
            finalUrl = `https://${finalUrl}`;
          }

          updatedSocialList.push({
            id: `social-${platform}`,
            platform: platform as SocialPlatform,
            url: finalUrl,
          });
        }
      });

      // 2. 프로필 객체 생성 (displayName은 기존 값 유지)
      const updatedProfile: UserProfile = {
        ...profile,
        displayName: profile.displayName,
        handle: data.handle.trim().replace(/^@/, ""),
        bio: data.bio?.trim() || "",
        avatarUrl: data.avatarUrl?.trim() || profile.avatarUrl || "",
      };

      // 3. 비동기 저장 처리
      await onSaveProfile(updatedProfile, updatedSocialList);
      handleClose();
    } catch (err: unknown) {
      console.error("프로필 저장 실패:", err);
      const errorMessage =
        err instanceof Error ? err.message : "프로필 저장 중 오류가 발생했습니다. 다시 시도해주세요.";
      setSubmitError(errorMessage);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-[540px] p-0 overflow-hidden rounded-[28px] border border-zinc-200/80 bg-white shadow-2xl"
        showCloseButton={true}
      >
        {/* 모달 상단 헤더 */}
        <div className="border-b border-zinc-100 bg-zinc-50/70 px-6 pt-6 pb-4">
          <DialogHeader className="gap-1 text-left">
            <div className="flex items-center gap-2 mb-1">
              <span className="flex size-7 items-center justify-center rounded-lg bg-[#0066cc]/10 text-[#0066cc]">
                <User className="size-4" />
              </span>
              <DialogTitle className="text-[19px] font-semibold tracking-tight text-[#1d1d1f]">
                프로필 수정
              </DialogTitle>
            </div>
            <DialogDescription className="text-[13px] text-zinc-500">
              마이페이지에 표시될 프로필 정보와 소셜 채널 링크를 수정합니다.
            </DialogDescription>
          </DialogHeader>

          {/* 탭 전환 바 */}
          <div className="mt-4 flex gap-4 border-b border-zinc-200">
            <button
              type="button"
              onClick={() => setActiveTab("profile")}
              className={`pb-2 text-[13px] font-semibold transition-colors border-b-2 -mb-px ${
                activeTab === "profile"
                  ? "border-[#0066cc] text-[#0066cc]"
                  : "border-transparent text-zinc-500 hover:text-zinc-800"
              }`}
            >
              기본 프로필
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("social")}
              className={`pb-2 text-[13px] font-semibold transition-colors border-b-2 -mb-px flex items-center gap-1.5 ${
                activeTab === "social"
                  ? "border-[#0066cc] text-[#0066cc]"
                  : "border-transparent text-zinc-500 hover:text-zinc-800"
              }`}
            >
              <Share2 className="size-3.5" />
              <span>소셜 링크</span>
            </button>
          </div>
        </div>

        {/* 폼 본문 영역 */}
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
          <div className="max-h-[60vh] overflow-y-auto px-6 py-5 space-y-5">
            {submitError && (
              <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200/80 p-3 text-[13px] text-red-600">
                <AlertCircle className="size-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            {/* TAB 1: 기본 프로필 정보 */}
            {activeTab === "profile" && (
              <>
                {/* 실시간 프로필 미니 프리뷰 */}
                <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/50 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      실시간 미리보기
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-[#0066cc]">
                      <Sparkles className="size-3" /> Live
                    </span>
                  </div>

                  <div className="flex items-center gap-3.5 bg-white rounded-xl p-3 border border-zinc-200/60 shadow-xs">
                    <div className="size-14 rounded-full overflow-hidden border-2 border-white shadow-sm shrink-0 bg-zinc-100">
                      <img
                        src={
                          watchedAvatarUrl ||
                          "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&h=300&fit=crop&crop=faces&q=80"
                        }
                        alt="Preview"
                        className="size-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&h=300&fit=crop&crop=faces&q=80";
                        }}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-[15px] text-zinc-900 truncate">
                          {watchedName || "내 프로필"}
                        </span>
                        <CheckCircle2 className="size-4 fill-[#0066cc] text-white shrink-0" />
                      </div>
                      <p className="text-[12px] text-zinc-500 font-medium">
                        @{watchedHandle.replace(/^@/, "") || "handle"}
                      </p>
                      {watchedBio ? (
                        <p className="text-[12px] text-zinc-600 line-clamp-1 mt-0.5">
                          {watchedBio}
                        </p>
                      ) : (
                        <p className="text-[12px] text-zinc-400 italic mt-0.5">
                          소개글이 비어있습니다.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* 프로필 이미지 선택 / 입력 */}
                <div>
                  <label className="block text-[13px] font-semibold text-[#1d1d1f] mb-2 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <ImageIcon className="size-3.5 text-zinc-500" />
                      프로필 이미지
                    </span>
                    {userPhotoUrl && (
                      <button
                        type="button"
                        onClick={() => setValue("avatarUrl", userPhotoUrl, { shouldValidate: true })}
                        className="text-[11px] font-medium text-[#0066cc] hover:underline"
                      >
                        Google 계정 사진 적용
                      </button>
                    )}
                  </label>

                  {/* 추천 프리셋 아바타 */}
                  <div className="mb-3">
                    <p className="text-[11px] text-zinc-400 mb-1.5">추천 아바타 프리셋</p>
                    <div className="flex flex-wrap gap-2">
                      {PRESET_AVATARS.map((preset, idx) => {
                        const isSelected = watchedAvatarUrl === preset.url;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setValue("avatarUrl", preset.url, { shouldValidate: true })}
                            className={`apple-press-scale relative size-10 rounded-full overflow-hidden border-2 transition-all ${
                              isSelected
                                ? "border-[#0066cc] ring-2 ring-[#0066cc]/30 scale-105"
                                : "border-zinc-200 hover:border-zinc-400 opacity-80 hover:opacity-100"
                            }`}
                            title={preset.name}
                          >
                            <img
                              src={preset.url}
                              alt={preset.name}
                              className="size-full object-cover"
                            />
                            {isSelected && (
                              <span className="absolute inset-0 bg-[#0066cc]/40 flex items-center justify-center text-white">
                                <Check className="size-3.5 stroke-[3]" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 이미지 URL 직접 입력 */}
                  <div className="relative">
                    <input
                      type="url"
                      {...register("avatarUrl")}
                      placeholder="이미지 웹 주소(URL) 직접 입력 (선택)"
                      className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-[13px] text-zinc-800 focus:border-[#0066cc] focus:ring-1 focus:ring-[#0066cc] outline-none transition-all placeholder:text-zinc-400"
                    />
                  </div>
                  {errors.avatarUrl && (
                    <p className="text-[12px] text-red-500 mt-1">{errors.avatarUrl.message}</p>
                  )}
                </div>

                {/* 이름 (Display Name) - 수정 불가 (읽기 전용) */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[13px] font-semibold text-[#1d1d1f] flex items-center gap-1.5">
                      이름 / 닉네임
                      <span className="inline-flex items-center gap-1 text-[11px] font-normal text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded-md">
                        <Lock className="size-3 text-zinc-400" /> 변경 불가
                      </span>
                    </label>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      value={profile.displayName || ""}
                      readOnly
                      disabled
                      className="w-full rounded-xl border border-zinc-200 bg-zinc-100/80 px-3.5 py-2.5 text-[14px] text-zinc-500 cursor-not-allowed select-none outline-none"
                    />
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-1">
                    이름(닉네임)은 고유 식별을 위해 가입 후 변경할 수 없습니다.
                  </p>
                </div>

                {/* 사용자 핸들 (Handle) */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[13px] font-semibold text-[#1d1d1f]">
                      사용자 핸들 (아이디) <span className="text-red-500">*</span>
                    </label>
                    <span className="text-[11px] text-zinc-400">
                      {watchedHandle.length}/30
                    </span>
                  </div>
                  <div className="relative flex items-center">
                    <span className="absolute left-3.5 text-zinc-400 font-semibold text-[14px]">
                      @
                    </span>
                    <input
                      type="text"
                      {...register("handle")}
                      placeholder="username"
                      maxLength={30}
                      className="w-full rounded-xl border border-zinc-200 pl-8 pr-3.5 py-2.5 text-[14px] text-zinc-800 focus:border-[#0066cc] focus:ring-1 focus:ring-[#0066cc] outline-none transition-all placeholder:text-zinc-400"
                    />
                  </div>
                  {errors.handle ? (
                    <p className="text-[12px] text-red-500 mt-1">{errors.handle.message}</p>
                  ) : (
                    <p className="text-[11px] text-zinc-400 mt-1">
                      영문, 숫자, 밑줄(_), 하이픈(-), 마침표(.)를 사용할 수 있습니다.
                    </p>
                  )}
                </div>

                {/* 소개글 (Bio) */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[13px] font-semibold text-[#1d1d1f]">
                      소개글 (Bio)
                    </label>
                    <span className="text-[11px] text-zinc-400">
                      {watchedBio.length}/200
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    {...register("bio")}
                    placeholder="자신을 소개하는 간단한 한 줄이나 설명을 입력해주세요."
                    maxLength={200}
                    className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-[14px] text-zinc-800 focus:border-[#0066cc] focus:ring-1 focus:ring-[#0066cc] outline-none transition-all placeholder:text-zinc-400 resize-none leading-relaxed"
                  />
                  {errors.bio && (
                    <p className="text-[12px] text-red-500 mt-1">{errors.bio.message}</p>
                  )}
                </div>
              </>
            )}

            {/* TAB 2: 소셜 링크 설정 */}
            {activeTab === "social" && (
              <div className="space-y-3.5">
                <div className="rounded-xl bg-blue-50/70 border border-blue-100 p-3 text-[12px] text-[#0066cc]">
                  💡 <strong>안내:</strong> URL을 입력한 플랫폼만 마이페이지 프로필 하단 소셜 아이콘 바에 활성화되어 표시됩니다. (비워두면 숨김 처리)
                </div>

                {SOCIAL_CONFIG.map(({ platform, label, placeholder }) => (
                  <div key={platform}>
                    <label className="block text-[12px] font-semibold text-zinc-700 mb-1 flex items-center justify-between">
                      <span>{label}</span>
                      {socialInputs[platform] ? (
                        <span className="text-[11px] text-emerald-600 font-medium">연결됨</span>
                      ) : (
                        <span className="text-[11px] text-zinc-400">미연결</span>
                      )}
                    </label>
                    <div className="relative flex items-center">
                      <input
                        type="text"
                        value={socialInputs[platform]}
                        onChange={(e) => handleSocialChange(platform, e.target.value)}
                        placeholder={placeholder}
                        className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-[13px] text-zinc-800 focus:border-[#0066cc] focus:ring-1 focus:ring-[#0066cc] outline-none transition-all placeholder:text-zinc-400"
                      />
                      {socialInputs[platform] && (
                        <button
                          type="button"
                          onClick={() => handleSocialChange(platform, "")}
                          className="absolute right-2.5 text-[11px] text-zinc-400 hover:text-zinc-600 p-1"
                        >
                          지우기
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 모달 하단 버튼 액션 바 */}
          <div className="flex items-center justify-end gap-2.5 border-t border-zinc-100 bg-zinc-50/50 px-6 py-4">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="apple-press-scale rounded-xl border border-zinc-200 bg-white px-4 py-2 text-[13px] font-medium text-zinc-700 hover:bg-zinc-100 transition-colors disabled:opacity-50"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={!hasChanges || isSubmitting}
              className="apple-press-scale flex items-center gap-1.5 rounded-xl bg-[#0066cc] hover:bg-[#0071e3] px-5 py-2 text-[13px] font-semibold text-white shadow-sm transition-all disabled:opacity-40 disabled:hover:bg-[#0066cc] disabled:cursor-not-allowed"
              title={!hasChanges ? "변경된 사항이 없습니다" : "변경사항 저장"}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>저장하는 중...</span>
                </>
              ) : (
                <>
                  <Check className="size-4 stroke-[2.5]" />
                  <span>{hasChanges ? "변경사항 저장" : "변경사항 없음"}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
