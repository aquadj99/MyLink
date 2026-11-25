"use client";

import React from "react";
import { UserProfile } from "@/types/link";
import { ThemeConfig } from "@/types/theme";
import { CheckCircle2, Edit3, Camera } from "lucide-react";

interface ProfileHeaderProps {
  profile: UserProfile;
  theme: ThemeConfig;
  onEditProfile?: () => void;
}

export function ProfileHeader({ profile, theme, onEditProfile }: ProfileHeaderProps) {
  const cleanHandle = (profile.handle || "user").replace(/^@/, "");

  return (
    <div className="flex flex-col items-center text-center">
      {/* 아바타 이미지 영역 */}
      <div className="relative mb-4 group">
        <div
          onClick={onEditProfile}
          className={`relative size-24 sm:size-28 overflow-hidden rounded-full border-2 border-white/60 shadow-[0_8px_24px_rgba(0,0,0,0.12)] ${
            onEditProfile ? "cursor-pointer" : ""
          }`}
          title={onEditProfile ? "프로필 사진 및 정보 수정" : undefined}
        >
          <img
            src={
              profile.avatarUrl ||
              "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&h=300&fit=crop&crop=faces&q=80"
            }
            alt={profile.displayName}
            className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
            onError={(e) => {
              (e.target as HTMLImageElement).src =
                "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&h=300&fit=crop&crop=faces&q=80";
            }}
          />

          {/* 마우스 호버 시 아바타 수정 오버레이 */}
          {onEditProfile && (
            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white backdrop-blur-[2px]">
              <Camera className="size-5" />
            </div>
          )}
        </div>

        {/* 아바타 우측 하단 수정 뱃지 버튼 */}
        {onEditProfile && (
          <button
            type="button"
            onClick={onEditProfile}
            aria-label="프로필 수정"
            title="프로필 수정"
            className="apple-press-scale absolute bottom-0 right-0 flex size-7 items-center justify-center rounded-full bg-[#0066cc] text-white shadow-md border-2 border-white transition-transform hover:scale-110 active:scale-95"
          >
            <Camera className="size-3.5 stroke-[2.5]" />
          </button>
        )}
      </div>

      {/* 표시 이름 & 인증 뱃지 */}
      <div className="flex items-center justify-center gap-1.5 mb-1">
        <h1
          className={`text-[22px] sm:text-[24px] font-semibold tracking-[-0.02em] leading-tight ${theme.textPrimaryClass}`}
        >
          {profile.displayName}
        </h1>
        <div title="인증된 프로필" className="flex items-center text-[#0066cc]">
          <CheckCircle2 className="size-5 fill-[#0066cc] text-white" />
        </div>
      </div>

      {/* 핸들 ID */}
      <p className="text-[13px] font-medium opacity-65 tracking-tight mb-2.5">
        @{cleanHandle}
      </p>

      {/* 바이오 (한 줄 소개) */}
      {profile.bio && (
        <p
          className={`max-w-xs sm:max-w-sm text-[14px] sm:text-[15px] font-normal leading-[1.5] whitespace-pre-line ${theme.textSecondaryClass}`}
        >
          {profile.bio}
        </p>
      )}

      {/* 프로필 수정 액션 버튼 */}
      {onEditProfile && (
        <div className="mt-3.5">
          <button
            type="button"
            onClick={onEditProfile}
            className="apple-press-scale inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white/80 hover:bg-white px-3.5 py-1.5 text-[12px] font-semibold text-zinc-700 shadow-xs backdrop-blur-md transition-all hover:border-[#0066cc]/40 hover:text-[#0066cc]"
            title="프로필 정보 및 소셜 채널 수정"
          >
            <Edit3 className="size-3.5 text-[#0066cc]" />
            <span>프로필 수정</span>
          </button>
        </div>
      )}
    </div>
  );
}
