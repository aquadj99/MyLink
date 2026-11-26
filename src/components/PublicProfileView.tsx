"use client";

import React, { useState } from "react";
import Link from "next/link";
import { UserProfile, SocialLink, LinkItem } from "@/types/link";
import { getTheme, ThemeConfig } from "@/types/theme";
import { ProfileHeader } from "@/components/ProfileHeader";
import { SocialIconsBar } from "@/components/SocialIconsBar";
import { LinkCard } from "@/components/LinkCard";
import { ProfileDropdown } from "@/components/ProfileDropdown";
import { useAuth } from "@/context/AuthContext";
import {
  Share2,
  Check,
  ExternalLink,
  Edit,
  LogIn,
  Home,
  Sparkles,
} from "lucide-react";

interface PublicProfileViewProps {
  userId: string;
  profile: UserProfile;
  socialLinks: SocialLink[];
  links: LinkItem[];
}

export function PublicProfileView({
  userId,
  profile,
  socialLinks,
  links,
}: PublicProfileViewProps) {
  const { user, signOut } = useAuth();
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const theme: ThemeConfig = getTheme(profile.themeId || "apple-modern");
  const isOwner = user && (user.uid === userId || user.displayName === profile.displayName);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2500);
  };

  const handleShare = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      showToast("프로필 주소가 클립보드에 복사되었습니다!");
    }
  };

  return (
    <div
      className={`min-h-screen w-full transition-colors duration-300 font-sans antialiased flex flex-col justify-between ${theme.pageBgClass}`}
    >
      {/* ========================================================= */}
      {/* 1. 상단 글로벌 헤더 바                                     */}
      {/* ========================================================= */}
      <header className="sticky top-0 z-30 w-full border-b border-black/5 bg-white/85 backdrop-blur-xl transition-all">
        <div className="w-full max-w-7xl mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8 gap-4">
          {/* 브랜드 로고 */}
          <Link
            href="/"
            className="flex items-center gap-3 shrink-0 group"
            title="MyLink 홈으로"
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#0066cc] text-white font-bold text-sm shadow-sm shrink-0 transition-transform group-hover:scale-105">
              M
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[17px] font-bold tracking-tight text-[#1d1d1f]">
                MyLink
              </span>
              <span className="rounded-full bg-blue-50 border border-blue-200/80 px-2 py-0.5 text-[11px] font-medium text-[#0066cc] shrink-0">
                공개 프로필
              </span>
            </div>
          </Link>

          {/* 우측 도구 및 네비게이션 */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* 링크 공유 버튼 */}
            <button
              type="button"
              onClick={handleShare}
              className="apple-press-scale flex size-8 sm:size-9 items-center justify-center rounded-full border border-black/10 bg-white text-[#1d1d1f] shadow-xs hover:bg-zinc-50 shrink-0"
              title="이 프로필 페이지 공유"
            >
              <Share2 className="size-4" />
            </button>

            {user ? (
              <>
                {/* 본인 페이지일 때 편집 바로가기 버튼 */}
                {isOwner ? (
                  <Link
                    href="/"
                    className="apple-press-scale flex items-center gap-1.5 rounded-full bg-[#0066cc] px-3.5 py-1.5 text-[13px] font-semibold text-white shadow-xs hover:bg-[#0071e3] transition-colors shrink-0 whitespace-nowrap"
                  >
                    <Edit className="size-3.5 stroke-[2.2]" />
                    <span>링크 편집하기</span>
                  </Link>
                ) : (
                  /* 다른 사람 페이지일 때 내 페이지 바로가기 */
                  <Link
                    href={`/${encodeURIComponent(user.displayName || user.uid)}`}
                    className="apple-press-scale hidden sm:flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50/80 px-3.5 py-1.5 text-[13px] font-semibold text-[#0066cc] shadow-xs hover:bg-blue-100 transition-colors shrink-0 whitespace-nowrap"
                    title="내 개인 페이지로 이동"
                  >
                    <ExternalLink className="size-3.5 stroke-[2.2]" />
                    <span>내 페이지</span>
                  </Link>
                )}

                {/* 대시보드 홈 링크 */}
                <Link
                  href="/"
                  className="apple-press-scale flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3 py-1.5 text-[13px] font-medium text-zinc-700 shadow-xs hover:bg-zinc-50 shrink-0 whitespace-nowrap"
                  title="관리 홈으로 이동"
                >
                  <Home className="size-3.5" />
                  <span className="hidden sm:inline">홈</span>
                </Link>

                {/* 구분선 */}
                <div className="h-4 w-px bg-zinc-200 shrink-0 mx-0.5" />

                {/* 프로필 드롭다운 */}
                <ProfileDropdown
                  user={user}
                  onSignOut={signOut}
                />
              </>
            ) : (
              /* 미로그인 방문자를 위한 MyLink 시작 버튼 */
              <Link
                href="/"
                className="apple-press-scale flex items-center gap-2 rounded-full bg-[#1d1d1f] hover:bg-black px-4 py-2 text-[13px] font-semibold text-white shadow-sm transition-all shrink-0 whitespace-nowrap"
              >
                <LogIn className="size-3.5 text-white" />
                <span>나만의 MyLink 만들기</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* ========================================================= */}
      {/* 2. 본인 페이지 미리보기 배너 (로그인된 본인인 경우)           */}
      {/* ========================================================= */}
      {isOwner && (
        <div className="w-full bg-[#0066cc]/10 border-b border-[#0066cc]/20 py-2 px-4 text-center">
          <div className="max-w-md mx-auto flex items-center justify-between text-[12px] sm:text-[13px] text-[#0066cc] font-medium">
            <span className="flex items-center gap-1.5">
              <Sparkles className="size-3.5 shrink-0" />
              <span>현재 본인의 공개 프로필 페이지를 보고 있습니다.</span>
            </span>
            <Link
              href="/"
              className="font-bold underline hover:opacity-80 shrink-0 ml-2"
            >
              프로필/링크 수정 →
            </Link>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. 중앙 모바일 카드 레이아웃                               */}
      {/* ========================================================= */}
      <main className="flex-1 flex flex-col items-center justify-start px-4 py-8 sm:py-12">
        <div
          className={`w-full max-w-[480px] rounded-[28px] sm:rounded-[36px] border p-6 sm:p-8 transition-all duration-300 shadow-xl ${theme.cardBgClass} ${theme.cardBorderClass}`}
        >
          {/* 상단: 프로필 카드 (이름, 소개글, 아바타, 핸들) */}
          <ProfileHeader
            profile={profile}
            theme={theme}
            editable={false}
          />

          {/* 소셜 채널 바 */}
          {socialLinks && socialLinks.length > 0 && (
            <div className="mt-5 mb-7">
              <SocialIconsBar socialLinks={socialLinks} theme={theme} />
            </div>
          )}

          {/* 하단: 링크 목록 (클릭 시 새 탭) */}
          <div className="space-y-3 mt-4">
            {links && links.length > 0 ? (
              links.map((link) => (
                <LinkCard
                  key={link.id}
                  link={link}
                  theme={theme}
                />
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-zinc-300/80 p-8 text-center bg-white/40">
                <p className="text-[14px] text-zinc-500 font-medium">
                  등록된 공개 링크가 없습니다.
                </p>
                {isOwner && (
                  <Link
                    href="/"
                    className="apple-press-scale mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#0066cc] px-4 py-1.5 text-[12px] font-semibold text-white shadow-xs"
                  >
                    <Edit className="size-3" />
                    <span>링크 추가하러 가기</span>
                  </Link>
                )}
              </div>
            )}
          </div>

          {/* 하단 카드 브랜딩 */}
          <div className="mt-8 pt-5 border-t border-black/5 flex flex-col items-center justify-center text-center">
            <Link
              href="/"
              className="flex items-center gap-1.5 text-[12px] font-medium opacity-60 hover:opacity-100 transition-opacity"
            >
              <span>MyLink</span>
              <span>•</span>
              <span>나만의 스마트 링크</span>
            </Link>
          </div>
        </div>
      </main>

      {/* ========================================================= */}
      {/* 4. 하단 글로벌 푸터 바                                     */}
      {/* ========================================================= */}
      <footer className="w-full py-6 text-center text-[12px] opacity-50">
        <div className="mx-auto max-w-md px-4 flex flex-col sm:flex-row items-center justify-center gap-2">
          <span>Powered by <strong>MyLink</strong></span>
          <span className="hidden sm:inline">|</span>
          <Link href="/" className="hover:underline">
            나도 무료로 만들기
          </Link>
        </div>
      </footer>

      {/* 토스트 알림 메시지 */}
      {toastMessage && (
        <aside
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 transform animate-in fade-in slide-in-from-bottom-3 duration-200"
        >
          <div className="flex items-center gap-2 rounded-full border border-black/10 bg-[#1d1d1f] px-5 py-2.5 text-[13px] font-medium text-white shadow-xl backdrop-blur-md">
            <Check className="size-4 text-[#2997ff]" />
            <span>{toastMessage}</span>
          </div>
        </aside>
      )}
    </div>
  );
}
