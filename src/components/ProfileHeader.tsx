"use client";

import React, { useState, useEffect, useRef } from "react";
import { UserProfile } from "@/types/link";
import { ThemeConfig } from "@/types/theme";
import {
  CheckCircle2,
  Edit2,
  Check,
  X,
  Camera,
  Image as ImageIcon,
  Sparkles,
} from "lucide-react";
import { PRESET_AVATARS } from "./EditProfileDialog";

interface ProfileHeaderProps {
  profile: UserProfile;
  theme: ThemeConfig;
  onUpdateProfile?: (updatedProfile: UserProfile) => Promise<void> | void;
  userPhotoUrl?: string | null;
  editable?: boolean;
}

export function ProfileHeader({
  profile,
  theme,
  onUpdateProfile,
  userPhotoUrl,
  editable = true,
}: ProfileHeaderProps) {
  // 현재 인라인 편집 중인 필드 ('displayName' | 'handle' | 'bio' | null)
  const [editingField, setEditingField] = useState<"displayName" | "handle" | "bio" | null>(null);

  // 인라인 입력 임시 값들
  const [tempName, setTempName] = useState(profile.displayName);
  const [tempHandle, setTempHandle] = useState((profile.handle || "user").replace(/^@/, ""));
  const [tempBio, setTempBio] = useState(profile.bio || "");

  // 아바타 인라인 팝오버 상태
  const [isAvatarPickerOpen, setIsAvatarPickerOpen] = useState(false);
  const [customAvatarUrl, setCustomAvatarUrl] = useState("");
  const avatarPickerRef = useRef<HTMLDivElement>(null);

  // 프로필 prop 변경 시 임시 값 동기화 (외부 변경 시)
  useEffect(() => {
    setTempName(profile.displayName);
    setTempHandle((profile.handle || "user").replace(/^@/, ""));
    setTempBio(profile.bio || "");
  }, [profile]);

  // 아바타 팝오버 외부 클릭 시 닫기
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (avatarPickerRef.current && !avatarPickerRef.current.contains(event.target as Node)) {
        setIsAvatarPickerOpen(false);
      }
    }
    if (isAvatarPickerOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isAvatarPickerOpen]);

  // 이름 저장 핸들러
  const handleSaveName = async () => {
    const trimmed = tempName.trim();
    setEditingField(null);

    if (!trimmed || trimmed === profile.displayName.trim()) {
      setTempName(profile.displayName);
      return;
    }

    if (onUpdateProfile) {
      await onUpdateProfile({
        ...profile,
        displayName: trimmed,
      });
    }
  };

  // 핸들 저장 핸들러
  const handleSaveHandle = async () => {
    const clean = tempHandle.replace(/^@/, "").trim();
    setEditingField(null);

    const origHandle = (profile.handle || "user").replace(/^@/, "").trim();
    if (!clean || clean === origHandle) {
      setTempHandle(origHandle);
      return;
    }

    if (onUpdateProfile) {
      await onUpdateProfile({
        ...profile,
        handle: clean,
      });
    }
  };

  // 소개글 저장 핸들러
  const handleSaveBio = async () => {
    const trimmed = tempBio.trim();
    setEditingField(null);

    if (trimmed === (profile.bio || "").trim()) {
      setTempBio(profile.bio || "");
      return;
    }

    if (onUpdateProfile) {
      await onUpdateProfile({
        ...profile,
        bio: trimmed,
      });
    }
  };

  // 아바타 변경 핸들러
  const handleSelectAvatar = async (url: string) => {
    setIsAvatarPickerOpen(false);
    const trimmed = url.trim();
    if (!trimmed || trimmed === (profile.avatarUrl || "").trim()) return;

    if (onUpdateProfile) {
      await onUpdateProfile({
        ...profile,
        avatarUrl: trimmed,
      });
    }
  };

  const cleanHandle = (profile.handle || "user").replace(/^@/, "");

  return (
    <div className="flex flex-col items-center text-center relative">
      {/* ========================================================= */}
      {/* 1. 아바타 이미지 영역 (클릭 시 인라인 사진 변경 팝오버)     */}
      {/* ========================================================= */}
      <div className="relative mb-4 group" ref={avatarPickerRef}>
        <div
          onClick={() => {
            if (editable) setIsAvatarPickerOpen((prev) => !prev);
          }}
          className={`relative size-24 sm:size-28 overflow-hidden rounded-full border-2 border-white/60 shadow-[0_8px_24px_rgba(0,0,0,0.12)] transition-all ${
            editable
              ? "cursor-pointer hover:ring-3 hover:ring-[#0066cc]/30 hover:scale-105 active:scale-95"
              : ""
          }`}
          title={editable ? "클릭하여 프로필 사진 즉시 변경" : undefined}
        >
          <img
            src={
              profile.avatarUrl ||
              "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&h=300&fit=crop&crop=faces&q=80"
            }
            alt={profile.displayName}
            className="size-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).src =
                "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&h=300&fit=crop&crop=faces&q=80";
            }}
          />

          {/* 마우스 호버 시 카메라 아이콘 오버레이 */}
          {editable && (
            <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white backdrop-blur-[1px]">
              <Camera className="size-5 mb-0.5" />
              <span className="text-[10px] font-semibold">사진 변경</span>
            </div>
          )}
        </div>

        {/* 아바타 우측 하단 수정 뱃지 */}
        {editable && (
          <button
            type="button"
            onClick={() => setIsAvatarPickerOpen((prev) => !prev)}
            aria-label="프로필 사진 변경"
            title="클릭하여 프로필 사진 즉시 변경"
            className="apple-press-scale absolute bottom-0 right-0 flex size-7 items-center justify-center rounded-full bg-[#0066cc] text-white shadow-md border-2 border-white transition-transform hover:scale-110 active:scale-95"
          >
            <Camera className="size-3.5 stroke-[2.5]" />
          </button>
        )}

        {/* 인라인 아바타 선택 팝오버 */}
        {isAvatarPickerOpen && editable && (
          <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 z-40 w-72 rounded-2xl bg-white p-3.5 shadow-2xl border border-zinc-200/90 text-left animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-zinc-100">
              <span className="text-[12px] font-semibold text-zinc-800 flex items-center gap-1.5">
                <Sparkles className="size-3.5 text-[#0066cc]" />
                프로필 사진 즉시 변경
              </span>
              <button
                type="button"
                onClick={() => setIsAvatarPickerOpen(false)}
                className="text-zinc-400 hover:text-zinc-600 p-0.5"
              >
                <X className="size-3.5" />
              </button>
            </div>

            {/* 추천 프리셋 아바타 */}
            <p className="text-[11px] text-zinc-400 mb-1.5">추천 프리셋 선택</p>
            <div className="grid grid-cols-6 gap-1.5 mb-3">
              {PRESET_AVATARS.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectAvatar(preset.url)}
                  className={`apple-press-scale relative size-9 rounded-full overflow-hidden border-2 transition-all ${
                    profile.avatarUrl === preset.url
                      ? "border-[#0066cc] ring-2 ring-[#0066cc]/30 scale-105"
                      : "border-zinc-200 hover:border-zinc-400"
                  }`}
                  title={preset.name}
                >
                  <img src={preset.url} alt={preset.name} className="size-full object-cover" />
                </button>
              ))}
            </div>

            {/* Google 계정 사진 사용 버튼 */}
            {userPhotoUrl && (
              <button
                type="button"
                onClick={() => handleSelectAvatar(userPhotoUrl)}
                className="w-full mb-2.5 rounded-lg bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 px-2.5 py-1 text-[11px] font-medium text-zinc-700 transition-colors text-center"
              >
                Google 계정 사진으로 설정
              </button>
            )}

            {/* 이미지 URL 직접 입력 */}
            <div className="flex items-center gap-1">
              <div className="relative flex-1">
                <input
                  type="url"
                  value={customAvatarUrl}
                  onChange={(e) => setCustomAvatarUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSelectAvatar(customAvatarUrl);
                  }}
                  placeholder="이미지 URL 직접 입력"
                  className="w-full rounded-lg border border-zinc-200 px-2 py-1 text-[11px] text-zinc-800 focus:border-[#0066cc] focus:ring-1 focus:ring-[#0066cc] outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => handleSelectAvatar(customAvatarUrl)}
                disabled={!customAvatarUrl.trim()}
                className="rounded-lg bg-[#0066cc] px-2.5 py-1 text-[11px] font-semibold text-white disabled:opacity-40"
              >
                적용
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* 2. 표시 이름 & 인증 뱃지 (클릭 시 인라인 즉시 수정)        */}
      {/* ========================================================= */}
      <div className="flex items-center justify-center gap-1.5 mb-1 max-w-full">
        {editingField === "displayName" && editable ? (
          <div className="flex items-center gap-1 bg-white/90 rounded-xl px-2 py-1 border border-[#0066cc] shadow-xs">
            <input
              type="text"
              autoFocus
              value={tempName}
              onChange={(e) => setTempName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSaveName();
                if (e.key === "Escape") {
                  setTempName(profile.displayName);
                  setEditingField(null);
                }
              }}
              onBlur={handleSaveName}
              maxLength={40}
              placeholder="이름 입력"
              className="text-[20px] sm:text-[22px] font-semibold text-center text-[#1d1d1f] bg-transparent outline-none w-48 sm:w-56 tracking-tight"
            />
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleSaveName();
              }}
              className="flex size-6 items-center justify-center rounded-full bg-[#0066cc] text-white hover:bg-[#0071e3]"
              title="저장 (Enter)"
            >
              <Check className="size-3.5 stroke-[2.5]" />
            </button>
          </div>
        ) : (
          <div
            onClick={() => {
              if (editable) {
                setTempName(profile.displayName);
                setEditingField("displayName");
              }
            }}
            className={`group flex items-center gap-1.5 rounded-xl px-2 py-0.5 transition-all ${
              editable
                ? "cursor-pointer hover:bg-black/5 hover:ring-1 hover:ring-black/10"
                : ""
            }`}
            title={editable ? "클릭하여 이름 즉시 수정" : undefined}
          >
            <h1
              className={`text-[22px] sm:text-[24px] font-semibold tracking-[-0.02em] leading-tight ${theme.textPrimaryClass}`}
            >
              {profile.displayName || "내 프로필"}
            </h1>
            <div title="인증된 프로필" className="flex items-center text-[#0066cc]">
              <CheckCircle2 className="size-5 fill-[#0066cc] text-white" />
            </div>
            {editable && (
              <Edit2 className="size-3.5 text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity ml-0.5" />
            )}
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* 3. 핸들 ID (@아이디) (클릭 시 인라인 즉시 수정)            */}
      {/* ========================================================= */}
      <div className="mb-2">
        {editingField === "handle" && editable ? (
          <div className="flex items-center gap-1 bg-white/90 rounded-lg px-2 py-0.5 border border-[#0066cc] shadow-xs">
            <span className="text-[13px] font-semibold text-zinc-400">@</span>
            <input
              type="text"
              autoFocus
              value={tempHandle}
              onChange={(e) => setTempHandle(e.target.value.replace(/^@/, ""))}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSaveHandle();
                if (e.key === "Escape") {
                  setTempHandle(cleanHandle);
                  setEditingField(null);
                }
              }}
              onBlur={handleSaveHandle}
              maxLength={30}
              placeholder="아이디"
              className="text-[13px] font-medium text-center text-zinc-700 bg-transparent outline-none w-28 sm:w-36 tracking-tight"
            />
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleSaveHandle();
              }}
              className="flex size-5 items-center justify-center rounded-full bg-[#0066cc] text-white hover:bg-[#0071e3]"
              title="저장 (Enter)"
            >
              <Check className="size-3 stroke-[2.5]" />
            </button>
          </div>
        ) : (
          <div
            onClick={() => {
              if (editable) {
                setTempHandle(cleanHandle);
                setEditingField("handle");
              }
            }}
            className={`group inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[13px] font-medium opacity-70 tracking-tight transition-all ${
              editable
                ? "cursor-pointer hover:bg-black/5 hover:opacity-100"
                : ""
            }`}
            title={editable ? "클릭하여 핸들 즉시 수정" : undefined}
          >
            <span>@{cleanHandle}</span>
            {editable && (
              <Edit2 className="size-3 text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity" />
            )}
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* 4. 바이오 (소개글) (클릭 시 인라인 즉시 수정)              */}
      {/* ========================================================= */}
      <div className="max-w-xs sm:max-w-sm w-full">
        {editingField === "bio" && editable ? (
          <div className="flex flex-col items-center gap-1.5 bg-white/95 rounded-2xl p-2.5 border border-[#0066cc] shadow-md w-full">
            <textarea
              autoFocus
              rows={2}
              value={tempBio}
              onChange={(e) => setTempBio(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSaveBio();
                }
                if (e.key === "Escape") {
                  setTempBio(profile.bio || "");
                  setEditingField(null);
                }
              }}
              onBlur={handleSaveBio}
              maxLength={200}
              placeholder="자신을 소개하는 간단한 한 줄을 입력해보세요."
              className="w-full text-center text-[13px] sm:text-[14px] text-zinc-800 bg-transparent outline-none resize-none leading-relaxed placeholder:text-zinc-400"
            />
            <div className="flex items-center justify-between w-full pt-1 border-t border-zinc-100 px-1">
              <span className="text-[11px] text-zinc-400">
                {tempBio.length}/200자 (Enter로 저장)
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setTempBio(profile.bio || "");
                    setEditingField(null);
                  }}
                  className="rounded-lg px-2 py-0.5 text-[11px] font-medium text-zinc-500 hover:bg-zinc-100"
                >
                  취소
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSaveBio();
                  }}
                  className="flex items-center gap-1 rounded-lg bg-[#0066cc] px-2.5 py-0.5 text-[11px] font-semibold text-white hover:bg-[#0071e3]"
                >
                  <Check className="size-3 stroke-[2.5]" />
                  <span>완료</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div
            onClick={() => {
              if (editable) {
                setTempBio(profile.bio || "");
                setEditingField("bio");
              }
            }}
            className={`group rounded-xl px-3 py-1.5 transition-all ${
              editable
                ? "cursor-pointer hover:bg-black/5"
                : ""
            }`}
            title={editable ? "클릭하여 소개글 즉시 수정" : undefined}
          >
            {profile.bio ? (
              <p
                className={`text-[14px] sm:text-[15px] font-normal leading-[1.5] whitespace-pre-line ${theme.textSecondaryClass} flex items-center justify-center gap-1`}
              >
                <span>{profile.bio}</span>
                {editable && (
                  <Edit2 className="size-3 text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                )}
              </p>
            ) : (
              editable && (
                <p className="text-[13px] text-zinc-400 italic hover:text-[#0066cc] flex items-center justify-center gap-1 py-1 border border-dashed border-zinc-300 rounded-xl">
                  <Edit2 className="size-3" />
                  <span>소개글을 작성해보세요 (클릭하여 입력)</span>
                </p>
              )
            )}
          </div>
        )}
      </div>

      {/* 인라인 수정 안내 힌트 (로그인 시 상단에 부드럽게 제공) */}
      {editable && (
        <p className="text-[11px] opacity-40 mt-3 font-medium flex items-center gap-1">
          <Sparkles className="size-3 text-[#0066cc]" />
          <span>사진, 이름, 아이디, 소개글을 클릭하면 바로 수정됩니다</span>
        </p>
      )}
    </div>
  );
}
