"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { MyLinkProfileData, LinkItem } from "@/types/link";
import { THEMES, getTheme, ThemeConfig } from "@/types/theme";
import {
  getMyLinkData,
  saveMyLinkData,
  resetToMockData,
  addLinkToFirestore,
  getLinksFromFirestore,
  sortLinksByLatest,
  updateLinkInFirestore,
  deleteLinkFromFirestore,
  getUserLinksPath,
  getUserDocPath,
  saveUserProfileToFirestore,
} from "@/lib/linkService";
import { ProfileHeader } from "@/components/ProfileHeader";
import { SocialIconsBar } from "@/components/SocialIconsBar";
import { LinkCard } from "@/components/LinkCard";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { QuickEditModal } from "@/components/QuickEditModal";
import { AddLinkDialog } from "@/components/AddLinkDialog";
import { EditLinkDialog } from "@/components/EditLinkDialog";
import { DeleteLinkModal } from "@/components/DeleteLinkModal";
import { useAuth } from "@/context/AuthContext";
import {
  RotateCcw,
  Share2,
  Edit3,
  Check,
  Plus,
  LogIn,
  LogOut,
  FolderGit2,
  Lock,
  Sparkles,
} from "lucide-react";

export default function MyLinkPage() {
  const { user, loading: authLoading, signInWithGoogle, signOut } = useAuth();

  const [data, setData] = useState<MyLinkProfileData | null>(null);
  const [currentThemeId, setCurrentThemeId] = useState<string>("apple-modern");
  const [isEditModalOpen, setIsEditModalOpen] = useState<boolean>(false);
  const [isAddLinkDialogOpen, setIsAddLinkDialogOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isDataLoading, setIsDataLoading] = useState<boolean>(true);

  // 링크 수정/삭제용 state
  const [editingLink, setEditingLink] = useState<LinkItem | null>(null);
  const [deletingLink, setDeletingLink] = useState<LinkItem | null>(null);

  // 현재 사용자 UID (로그인 시 user.uid, 미로그인 시 null)
  const currentUid = user ? user.uid : null;

  // 토스트 메시지 유틸리티
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2500);
  };

  // 로그인 상태 또는 사용자 UID 변경 시 데이터 로드
  useEffect(() => {
    let isMounted = true;

    async function loadUserData() {
      if (authLoading) return;

      setIsDataLoading(true);
      if (currentUid) {
        // 로그인 상태: users/{user.uid}/links 로드
        const loaded = await getMyLinkData(currentUid);
        if (!isMounted) return;

        // 구글 프로필 정보로 초기 세팅 (이름, 사진 등)
        const updatedProfile = {
          ...loaded.profile,
          displayName: loaded.profile.displayName || user?.displayName || "내 프로필",
          avatarUrl: loaded.profile.avatarUrl || user?.photoURL || "",
        };

        // Firestore users/{uid} 에 기본 유저 정보 동기화
        await saveUserProfileToFirestore(currentUid, updatedProfile, {
          email: user?.email,
          displayName: user?.displayName,
          photoURL: user?.photoURL,
        });

        const finalData = { ...loaded, profile: updatedProfile };
        setData(finalData);
        if (finalData.profile.themeId && THEMES[finalData.profile.themeId]) {
          setCurrentThemeId(finalData.profile.themeId);
        }
      } else {
        // 미로그인 상태
        setData(null);
      }
      setIsDataLoading(false);
    }

    loadUserData();

    return () => {
      isMounted = false;
    };
  }, [user, currentUid, authLoading]);

  const theme: ThemeConfig = getTheme(currentThemeId);

  // 테마 변경 핸들러
  const handleSelectTheme = (themeId: string) => {
    setCurrentThemeId(themeId);
    if (data && currentUid) {
      const updated = {
        ...data,
        profile: {
          ...data.profile,
          themeId,
        },
      };
      setData(updated);
      saveMyLinkData(updated, currentUid);
      showToast(`'${THEMES[themeId]?.name || themeId}' 테마가 적용되었습니다.`);
    }
  };

  // 신규 링크 추가 핸들러 (Firestore: users/{user.uid}/links)
  const handleAddNewLink = async (newLinkData: Omit<LinkItem, "id">) => {
    if (!currentUid) {
      showToast("로그인 후 링크를 추가할 수 있습니다.");
      return;
    }

    try {
      // 1. Firestore users/{user.uid}/links 컬렉션에 새 문서 추가
      const savedLink = await addLinkToFirestore(newLinkData, currentUid);

      // 2. 링크 추가 완료 후 Firestore에서 최신 링크 목록 1회 재조회하여 목록 갱신
      try {
        const freshLinks = await getLinksFromFirestore(currentUid);
        if (freshLinks.length > 0) {
          setData((prev) => (prev ? { ...prev, links: freshLinks } : prev));
        } else if (data) {
          const updatedLinks = sortLinksByLatest([savedLink, ...(data.links || [])]);
          setData((prev) => (prev ? { ...prev, links: updatedLinks } : prev));
        }
      } catch (err) {
        console.warn("최신 링크 목록 재조회 실패, 로컬 상태로 반영:", err);
        if (data) {
          const updatedLinks = sortLinksByLatest([savedLink, ...(data.links || [])]);
          setData((prev) => (prev ? { ...prev, links: updatedLinks } : prev));
        }
      }

      showToast(`'${savedLink.title}' 링크가 성공적으로 추가되었습니다.`);
    } catch (error) {
      console.error("Firestore 링크 저장 실패:", error);
      showToast("링크 저장에 실패했습니다. Firebase 설정을 확인해주세요.");
      throw error;
    }
  };

  // 빠른 수정 저장 핸들러
  const handleSaveQuickEdit = (newData: MyLinkProfileData) => {
    if (!currentUid) return;
    setData(newData);
    setCurrentThemeId(newData.profile.themeId);
    saveMyLinkData(newData, currentUid);
    showToast("프로필 및 링크 정보가 저장되었습니다.");
  };

  // 링크 수정 핸들러 (Firestore: users/{user.uid}/links/{id} 업데이트)
  const handleEditLink = async (id: string, updates: Partial<Omit<LinkItem, "id">>) => {
    if (!currentUid) return;
    try {
      await Promise.all([
        updateLinkInFirestore(id, updates, currentUid),
        new Promise((resolve) => setTimeout(resolve, 800)),
      ]);

      setData((prev) => {
        if (!prev) return prev;
        const updatedLinks = prev.links.map((l) =>
          l.id === id ? { ...l, ...updates } : l
        );
        return { ...prev, links: updatedLinks };
      });

      showToast(`'${updates.title ?? "링크"}' 정보가 수정되었습니다.`);
    } catch (error) {
      console.error("Firestore 링크 수정 실패:", error);
      showToast("링크 수정에 실패했습니다. Firebase 설정을 확인해주세요.");
      throw error;
    }
  };

  // 링크 삭제 핸들러 (Firestore: users/{user.uid}/links/{id} 삭제)
  const handleDeleteLink = async (id: string) => {
    if (!currentUid) return;
    const targetLink = data?.links.find((l) => l.id === id);
    try {
      await Promise.all([
        deleteLinkFromFirestore(id, currentUid),
        new Promise((resolve) => setTimeout(resolve, 800)),
      ]);

      setData((prev) => {
        if (!prev) return prev;
        return { ...prev, links: prev.links.filter((l) => l.id !== id) };
      });

      showToast(`'${targetLink?.title ?? "링크"}' 링크가 삭제되었습니다.`);
    } catch (error) {
      console.error("Firestore 링크 삭제 실패:", error);
      showToast("링크 삭제에 실패했습니다. Firebase 설정을 확인해주세요.");
      throw error;
    }
  };

  // 샘플 데이터 원클릭 리셋 핸들러
  const handleResetData = () => {
    if (!currentUid) return;
    if (
      window.confirm(
        "초기 시연용 기본 더미 데이터로 리셋하시겠습니까?"
      )
    ) {
      const resetData = resetToMockData(currentUid);
      setData(resetData);
      setCurrentThemeId(resetData.profile.themeId);
      showToast("기본 데이터로 복원되었습니다.");
    }
  };

  // 링크 공유 (클립보드 복사)
  const handleShare = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      showToast("프로필 링크가 클립보드에 복사되었습니다!");
    }
  };

  // 구글 로그인 처리
  const handleGoogleLogin = async () => {
    try {
      await signInWithGoogle();
      showToast("구글 계정으로 로그인되었습니다.");
    } catch {
      showToast("로그인에 실패했습니다. 팝업 차단 여부를 확인해주세요.");
    }
  };

  // 로그아웃 처리
  const handleSignOut = async () => {
    try {
      await signOut();
      showToast("로그아웃되었습니다.");
    } catch {
      showToast("로그아웃 처리에 실패했습니다.");
    }
  };

  return (
    <div
      className={`min-h-screen w-full transition-colors duration-300 font-sans antialiased flex flex-col justify-between ${theme.pageBgClass}`}
    >
      {/* ========================================================= */}
      {/* 1. 상단 글로벌 헤더 바 (구글 로그인 및 유저 정보/경로 표시)   */}
      {/* ========================================================= */}
      <header className="sticky top-0 z-30 w-full border-b border-black/5 bg-white/80 backdrop-blur-xl transition-all">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          {/* 브랜드 로고 및 현재 경로/사용자 뱃지 */}
          <div className="flex items-center gap-3">
            <span className="flex size-8 items-center justify-center rounded-xl bg-[#0066cc] text-white font-bold text-sm shadow-sm">
              M
            </span>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-[16px] font-semibold tracking-tight text-[#1d1d1f]">
                  MyLink
                </span>
                {user ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200/60 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                    <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    로그인됨
                  </span>
                ) : (
                  <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-semibold text-zinc-600">
                    Guest Mode
                  </span>
                )}
              </div>

              {/* Firestore 경로 및 사용자 UID 표시 */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 text-[11px] text-zinc-500 font-mono">
                <div className="flex items-center gap-1">
                  <FolderGit2 className="size-3 text-zinc-400" />
                  <span>유저:</span>
                  <span className="font-semibold text-zinc-700">
                    {user ? getUserDocPath(user.uid) : "미인증"}
                  </span>
                </div>
                {user && (
                  <>
                    <span className="hidden sm:inline text-zinc-300">•</span>
                    <div className="flex items-center gap-1">
                      <span>링크 컬렉션:</span>
                      <span className="font-semibold text-zinc-700 underline decoration-zinc-300">
                        {getUserLinksPath(user.uid)}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* 우측 컨트롤 도구들 */}
          <div className="flex items-center gap-2 sm:gap-3">
            {user ? (
              <>
                {/* 테마 스위처 */}
                <ThemeSwitcher
                  currentThemeId={currentThemeId}
                  onSelectTheme={handleSelectTheme}
                />

                {/* 새 링크 추가 다이얼로그 버튼 */}
                <button
                  type="button"
                  onClick={() => setIsAddLinkDialogOpen(true)}
                  className="apple-press-scale flex items-center gap-1.5 rounded-full bg-[#0066cc] px-3.5 py-1.5 text-[13px] font-semibold text-white shadow-sm hover:bg-[#0071e3] transition-colors"
                  title="새 링크 추가"
                >
                  <Plus className="size-3.5 stroke-[2.5]" />
                  <span className="hidden sm:inline">링크 추가</span>
                </button>

                {/* 빠른 수정 버튼 */}
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(true)}
                  className="apple-press-scale flex items-center gap-1.5 rounded-full border border-black/10 bg-white/90 px-3 py-1.5 text-[13px] font-medium text-[#1d1d1f] shadow-sm backdrop-blur-md hover:bg-white"
                  title="프로필 및 링크 빠른 편집"
                >
                  <Edit3 className="size-3.5 text-[#0066cc]" />
                  <span className="hidden md:inline">빠른 편집</span>
                </button>

                {/* 공유하기 버튼 */}
                <button
                  type="button"
                  onClick={handleShare}
                  className="apple-press-scale flex size-8 items-center justify-center rounded-full border border-black/10 bg-white/90 text-[#1d1d1f] shadow-sm backdrop-blur-md hover:bg-white"
                  title="프로필 링크 공유"
                >
                  <Share2 className="size-3.5" />
                </button>

                {/* 초기화 버튼 */}
                <button
                  type="button"
                  onClick={handleResetData}
                  className="apple-press-scale flex size-8 items-center justify-center rounded-full border border-black/10 bg-white/90 text-zinc-500 shadow-sm backdrop-blur-md hover:bg-white hover:text-red-500"
                  title="샘플 데이터로 초기화"
                >
                  <RotateCcw className="size-3.5" />
                </button>

                {/* 유저 아바타 및 로그아웃 버튼 */}
                <div className="flex items-center gap-2 pl-2 border-l border-zinc-200">
                  {user.photoURL ? (
                    <Image
                      src={user.photoURL}
                      alt={user.displayName || "User"}
                      width={32}
                      height={32}
                      className="size-8 rounded-full border border-black/10 shadow-sm object-cover"
                      unoptimized
                    />
                  ) : (
                    <div className="size-8 rounded-full bg-zinc-200 flex items-center justify-center text-xs font-bold text-zinc-700">
                      {user.displayName?.[0] || "U"}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="apple-press-scale flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-100 hover:bg-zinc-200/80 px-2.5 py-1.5 text-[12px] font-medium text-zinc-700 transition-colors"
                    title="로그아웃"
                  >
                    <LogOut className="size-3.5 text-zinc-500" />
                    <span className="hidden sm:inline">로그아웃</span>
                  </button>
                </div>
              </>
            ) : (
              /* 미로그인 상태 시 구글 로그인 버튼 */
              <button
                type="button"
                onClick={handleGoogleLogin}
                className="apple-press-scale flex items-center gap-2 rounded-full bg-[#1d1d1f] hover:bg-black px-4 py-2 text-[13px] font-semibold text-white shadow-sm transition-all"
              >
                <LogIn className="size-4 text-white" />
                <span>Google 로그인</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ========================================================= */}
      {/* 2. 중앙 컨텐츠 영역 (로그인 여부에 따른 화면 분기)          */}
      {/* ========================================================= */}
      <main className="flex-1 flex flex-col items-center justify-start px-4 py-8 sm:py-12">
        {authLoading || isDataLoading ? (
          /* 로딩 스켈레톤 상태 */
          <div className="flex flex-col items-center justify-center py-24 gap-3">
            <div className="size-9 animate-spin rounded-full border-3 border-[#0066cc] border-t-transparent" />
            <p className="text-[14px] text-zinc-500 font-medium">
              인증 정보 및 링크 데이터를 불러오는 중...
            </p>
          </div>
        ) : !user ? (
          /* ========================================================= */
          /* 2-A. 미로그인 상태 안내 화면 (설명 문구 및 구글 로그인 CTA) */
          /* ========================================================= */
          <div className="w-full max-w-[480px] rounded-[32px] border border-black/10 bg-white/95 p-8 sm:p-10 shadow-xl backdrop-blur-xl text-center animate-in fade-in zoom-in-95 duration-200">
            <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#0066cc] to-[#38bdf8] text-white shadow-lg shadow-blue-500/20">
              <Lock className="size-8" />
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-[12px] font-semibold text-[#0066cc] mb-3">
              <Sparkles className="size-3.5" />
              로그인 후 이용 가능
            </span>

            <h2 className="text-[22px] sm:text-[24px] font-bold text-[#1d1d1f] tracking-tight">
              나만의 링크 허브 만들기
            </h2>
            <p className="mt-2.5 text-[14px] text-zinc-600 leading-relaxed">
              Google 계정으로 로그인하시면{" "}
              <strong className="text-zinc-900 font-semibold">
                users/&#123;uid&#125;/links
              </strong>
              에 개인화된 링크 목록이 안전하게 연동되며, 나만의 프로필과 링크를 등록·관리할 수 있습니다.
            </p>

            <div className="mt-8 space-y-3">
              <button
                type="button"
                onClick={handleGoogleLogin}
                className="apple-press-scale flex w-full items-center justify-center gap-3 rounded-2xl bg-[#0066cc] hover:bg-[#0071e3] py-3.5 px-5 text-[15px] font-semibold text-white shadow-md shadow-blue-500/20 transition-all"
              >
                <svg className="size-4 fill-current" viewBox="0 0 24 24">
                  <path d="M12.24 10.285V13.4h6.887C18.2 16.14 15.645 18 12.24 18c-3.315 0-6-2.685-6-6s2.685-6 6-6c1.47 0 2.815.54 3.86 1.425l2.42-2.42C16.89 3.48 14.67 2.6 12.24 2.6 7.02 2.6 2.8 6.82 2.8 12.04s4.22 9.44 9.44 9.44c5.455 0 9.085-3.835 9.085-9.25 0-.62-.065-1.225-.185-1.945H12.24z" />
                </svg>
                <span>Google 계정으로 계속하기</span>
              </button>

              <div className="rounded-xl bg-zinc-50 border border-zinc-100 p-3.5 text-[12px] text-zinc-500 text-left">
                💡 <strong>안내:</strong> 로그인 없이 볼 수 있는 공용/익명 데이터 대신 각 계정의 UID별 독립된 저장 공간이 제공됩니다.
              </div>
            </div>
          </div>
        ) : (
          /* ========================================================= */
          /* 2-B. 로그인 완료 상태: 스마트폰 모바일 뷰 카드 레이아웃     */
          /* ========================================================= */
          data && (
            <div
              className={`w-full max-w-[480px] rounded-[28px] sm:rounded-[36px] border p-6 sm:p-8 transition-all duration-300 ${theme.cardBgClass} ${theme.cardBorderClass}`}
            >
              {/* 프로필 헤더 (아바타, 이름, 인증 뱃지, 바이오) */}
              <ProfileHeader profile={data.profile} theme={theme} />

              {/* 소셜 아이콘 바 */}
              <div className="mt-5 mb-7">
                <SocialIconsBar socialLinks={data.socialLinks} theme={theme} />
              </div>

              {/* 링크 목록 스택 (Links Stack) */}
              <div className="space-y-3">
                {data.links && data.links.filter((l) => l.isActive).length > 0 ? (
                  <>
                    {data.links
                      .filter((l) => l.isActive)
                      .map((link) => (
                        <LinkCard
                          key={link.id}
                          link={link}
                          theme={theme}
                          onEdit={(l) => setEditingLink(l)}
                          onDelete={(l) => setDeletingLink(l)}
                          isEditing={editingLink?.id === link.id}
                        />
                      ))}

                    {/* 프로필 카드 내부 인라인 새 링크 추가 버튼 */}
                    <button
                      type="button"
                      onClick={() => setIsAddLinkDialogOpen(true)}
                      className="apple-press-scale group flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-black/15 py-3.5 text-[13px] font-medium opacity-70 transition-all hover:opacity-100 hover:border-[#0066cc] hover:bg-black/5"
                    >
                      <Plus className="size-4 text-[#0066cc]" />
                      <span>새 링크 추가하기</span>
                    </button>
                  </>
                ) : (
                  <div className="rounded-2xl border border-dashed border-zinc-300 p-8 text-center">
                    <p className="text-[14px] text-zinc-500">
                      등록된 링크가 없습니다.
                    </p>
                    <p className="text-[12px] text-zinc-400 mt-1">
                      첫 번째 링크를 등록하여 나만의 페이지를 완성해보세요!
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsAddLinkDialogOpen(true)}
                        className="apple-press-scale flex items-center gap-1.5 rounded-full bg-[#0066cc] px-4 py-2 text-[13px] font-semibold text-white shadow-sm hover:bg-[#0071e3]"
                      >
                        <Plus className="size-3.5 stroke-[2.5]" />
                        <span>새 링크 추가</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleResetData}
                        className="text-[13px] font-medium text-zinc-500 hover:text-zinc-800 hover:underline px-2"
                      >
                        샘플 데이터 채우기
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* 모바일 카드 내부 하단 브랜딩 */}
              <div className="mt-8 pt-5 border-t border-black/5 flex flex-col items-center justify-center text-center">
                <div className="flex items-center gap-1.5 text-[12px] font-medium opacity-60">
                  <span>MyLink</span>
                  <span>•</span>
                  <span>스마트 멀티링크</span>
                </div>
                <p className="text-[11px] opacity-40 mt-1">
                  users/{user.uid.slice(0, 8)}... 경로에 안전하게 저장됨
                </p>
              </div>
            </div>
          )
        )}
      </main>

      {/* ========================================================= */}
      {/* 3. 하단 글로벌 푸터 바                                    */}
      {/* ========================================================= */}
      <footer className="w-full py-6 text-center text-[12px] opacity-50">
        <div className="mx-auto max-w-md px-4 flex flex-col sm:flex-row items-center justify-center gap-2">
          <span>Powered by <strong>MyLink</strong></span>
          <span className="hidden sm:inline">|</span>
          <span>Google Firebase &amp; Firestore 인증 연동</span>
        </div>
      </footer>

      {/* 다이얼로그 및 모달 컴포넌트들 (로그인 상태일 때만 활성화) */}
      {user && data && (
        <>
          <AddLinkDialog
            isOpen={isAddLinkDialogOpen}
            onOpenChange={setIsAddLinkDialogOpen}
            onAddLink={handleAddNewLink}
            currentTheme={theme}
            existingLinks={data.links}
          />

          <EditLinkDialog
            isOpen={editingLink !== null}
            onOpenChange={(open) => {
              if (!open) setEditingLink(null);
            }}
            link={editingLink}
            onEditLink={handleEditLink}
            currentTheme={theme}
            existingLinks={data.links}
          />

          <DeleteLinkModal
            isOpen={deletingLink !== null}
            onClose={() => setDeletingLink(null)}
            link={deletingLink}
            onDeleteLink={handleDeleteLink}
          />

          <QuickEditModal
            isOpen={isEditModalOpen}
            onClose={() => setIsEditModalOpen(false)}
            data={data}
            onSave={handleSaveQuickEdit}
          />
        </>
      )}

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
