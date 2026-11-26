"use client";

import React, { useState, useRef, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { User } from "firebase/auth";
import { UserProfile } from "@/types/link";
import {
  User as UserIcon,
  LogOut,
  ChevronDown,
  ExternalLink,
  UserPen,
  LayoutDashboard,
  Check,
  Copy,
} from "lucide-react";

interface ProfileDropdownProps {
  user: User;
  profile?: UserProfile;
  onSignOut: () => Promise<void> | void;
  onOpenEditProfile?: () => void;
}

export function ProfileDropdown({
  user,
  profile,
  onSignOut,
  onOpenEditProfile,
}: ProfileDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // 프로필 표시 이름 및 핸들
  const displayName = profile?.displayName || user.displayName || "내 프로필";
  const handle = (profile?.handle || user.uid.slice(0, 8)).replace(/^@/, "");
  const avatarUrl = profile?.avatarUrl || user.photoURL || "";

  // 개인별 페이지 경로 (URL 인코딩)
  const myPageUrl = `/${encodeURIComponent(displayName)}`;

  // 외부 클릭 시 닫기
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // 프로필 주소 클립보드 복사
  const handleCopyLink = async () => {
    if (typeof window !== "undefined") {
      const fullUrl = `${window.location.origin}${myPageUrl}`;
      try {
        await navigator.clipboard.writeText(fullUrl);
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
      } catch (err) {
        console.error("클립보드 복사 실패:", err);
      }
    }
  };

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      {/* 드롭다운 트리거 버튼 */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="apple-press-scale flex items-center gap-2 rounded-full border border-black/10 bg-white/90 pl-1 pr-2.5 py-1 text-[13px] font-medium text-[#1d1d1f] shadow-xs backdrop-blur-md hover:bg-zinc-50 hover:border-black/20 transition-all"
        aria-expanded={isOpen}
        aria-haspopup="true"
        title="계정 및 개인 페이지 메뉴"
      >
        {avatarUrl ? (
          <Image
            src={avatarUrl}
            alt={displayName}
            width={28}
            height={28}
            className="size-7 rounded-full border border-black/10 shadow-xs object-cover shrink-0"
            unoptimized
          />
        ) : (
          <div className="size-7 rounded-full bg-gradient-to-tr from-[#0066cc] to-[#38bdf8] flex items-center justify-center text-xs font-bold text-white shrink-0 shadow-xs">
            {displayName[0] || "U"}
          </div>
        )}

        <span className="max-w-[90px] sm:max-w-[120px] truncate font-semibold text-[13px]">
          {displayName}
        </span>

        <ChevronDown
          className={`size-3.5 text-zinc-400 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-zinc-700" : ""
          }`}
        />
      </button>

      {/* 드롭다운 팝오버 메뉴 */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 z-50 w-72 rounded-2xl border border-black/10 bg-white/95 p-2 shadow-2xl backdrop-blur-2xl animate-in fade-in zoom-in-95 duration-150">
          {/* 상단: 유저 기본 정보 헤더 */}
          <div className="p-3 bg-zinc-50/80 rounded-xl mb-1.5 border border-zinc-100/80">
            <div className="flex items-center gap-3">
              {avatarUrl ? (
                <Image
                  src={avatarUrl}
                  alt={displayName}
                  width={42}
                  height={42}
                  className="size-10.5 rounded-full border border-black/10 shadow-xs object-cover shrink-0"
                  unoptimized
                />
              ) : (
                <div className="size-10.5 rounded-full bg-gradient-to-tr from-[#0066cc] to-[#38bdf8] flex items-center justify-center text-sm font-bold text-white shrink-0">
                  {displayName[0] || "U"}
                </div>
              )}
              <div className="flex flex-col min-w-0 flex-1">
                <span className="font-bold text-[14px] text-[#1d1d1f] truncate leading-tight">
                  {displayName}
                </span>
                <span className="text-[12px] text-zinc-500 truncate mt-0.5">
                  @{handle}
                </span>
                {user.email && (
                  <span className="text-[11px] text-zinc-400 truncate mt-0.5 font-mono">
                    {user.email}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* 메뉴 아이템 1: 개인별 페이지 이동 (핵심 요구사항) */}
          <Link
            href={myPageUrl}
            onClick={() => setIsOpen(false)}
            className="group flex items-center justify-between rounded-xl px-3 py-2.5 text-[13px] font-medium text-zinc-800 hover:bg-blue-50/80 hover:text-[#0066cc] transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex size-7 items-center justify-center rounded-lg bg-blue-50 text-[#0066cc] group-hover:bg-[#0066cc] group-hover:text-white transition-colors">
                <UserIcon className="size-3.5 stroke-[2.2]" />
              </div>
              <div className="flex flex-col text-left">
                <span className="font-semibold text-[13px]">내 페이지 이동</span>
                <span className="text-[11px] text-zinc-400 group-hover:text-blue-500/80">
                  /{displayName}
                </span>
              </div>
            </div>
            <ExternalLink className="size-3.5 text-zinc-400 group-hover:text-[#0066cc] transition-colors" />
          </Link>

          {/* 메뉴 아이템 2: 개인별 페이지 링크 복사 */}
          <button
            type="button"
            onClick={handleCopyLink}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-[13px] font-medium text-zinc-700 hover:bg-zinc-100 transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex size-7 items-center justify-center rounded-lg bg-zinc-100 text-zinc-600">
                {isCopied ? (
                  <Check className="size-3.5 text-emerald-600" />
                ) : (
                  <Copy className="size-3.5" />
                )}
              </div>
              <span>{isCopied ? "주소 복사 완료!" : "내 페이지 주소 복사"}</span>
            </div>
            {isCopied && (
              <span className="text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                복사됨
              </span>
            )}
          </button>

          {/* 메뉴 아이템 3: 프로필 수정 (옵션) */}
          {onOpenEditProfile && (
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onOpenEditProfile();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-zinc-700 hover:bg-zinc-100 transition-colors"
            >
              <div className="flex size-7 items-center justify-center rounded-lg bg-zinc-100 text-zinc-600">
                <UserPen className="size-3.5" />
              </div>
              <span>프로필 수정</span>
            </button>
          )}

          {/* 메뉴 아이템 4: 링크 관리 홈으로 이동 */}
          <Link
            href="/"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-zinc-700 hover:bg-zinc-100 transition-colors"
          >
            <div className="flex size-7 items-center justify-center rounded-lg bg-zinc-100 text-zinc-600">
              <LayoutDashboard className="size-3.5" />
            </div>
            <span>대시보드 (링크 관리)</span>
          </Link>

          <div className="my-1.5 h-px bg-zinc-100" />

          {/* 메뉴 아이템 5: 로그아웃 */}
          <button
            type="button"
            onClick={async () => {
              setIsOpen(false);
              await onSignOut();
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-red-600 hover:bg-red-50 transition-colors"
          >
            <div className="flex size-7 items-center justify-center rounded-lg bg-red-50 text-red-600">
              <LogOut className="size-3.5" />
            </div>
            <span>로그아웃</span>
          </button>
        </div>
      )}
    </div>
  );
}
