"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { LinkItem, MyLinkProfileData, UserProfile, SocialLink } from "@/types/link";
import {
  getMyLinkData,
  addLinkToFirestore,
  updateLinkInFirestore,
  deleteLinkFromFirestore,
  updateProfile,
  saveMyLinkData,
  resetToMockData,
  saveUserProfileToFirestore,
} from "@/lib/linkService";

export const MYLINK_QUERY_KEY = "myLinkData";

/**
 * 사용자별 MyLink 전체 데이터 조회 쿼리 훅
 */
export function useMyLinkQuery(
  userId: string | null,
  authUser?: { email?: string | null; displayName?: string | null; photoURL?: string | null } | null
) {
  return useQuery<MyLinkProfileData | null>({
    queryKey: [MYLINK_QUERY_KEY, userId],
    enabled: !!userId,
    queryFn: async () => {
      if (!userId) return null;
      const loaded = await getMyLinkData(userId);

      // 구글 인증 정보로 프로필 초기 동기화 (기존 동작 호환)
      const updatedProfile: UserProfile = {
        ...loaded.profile,
        displayName: loaded.profile.displayName || authUser?.displayName || "내 프로필",
        avatarUrl: loaded.profile.avatarUrl || authUser?.photoURL || "",
      };

      if (authUser) {
        saveUserProfileToFirestore(userId, updatedProfile, {
          email: authUser.email,
          displayName: authUser.displayName,
          photoURL: authUser.photoURL,
        }).catch((e) => console.warn("Firestore 기본 유저 정보 동기화 무시:", e));
      }

      return {
        ...loaded,
        profile: updatedProfile,
      };
    },
  });
}

/**
 * 신규 링크 추가 뮤테이션 훅 (낙관적 업데이트 적용)
 */
export function useAddLinkMutation(userId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (newLinkData: Omit<LinkItem, "id">) => {
      if (!userId) throw new Error("로그인이 필요합니다.");
      return await addLinkToFirestore(newLinkData, userId);
    },
    onMutate: async (newLinkData) => {
      if (!userId) return;
      // 1. 진행 중인 쿼리 취소
      await queryClient.cancelQueries({ queryKey: [MYLINK_QUERY_KEY, userId] });

      // 2. 이전 캐시 스냅샷 저장
      const previousData = queryClient.getQueryData<MyLinkProfileData>([MYLINK_QUERY_KEY, userId]);

      // 3. 낙관적 임시 링크 생성 및 캐시 즉시 반영
      const optimisticLink: LinkItem = {
        ...newLinkData,
        id: `optimistic-${Date.now()}`,
        createdAt: new Date().toISOString(),
        createdat: new Date().toISOString(),
      };

      if (previousData) {
        queryClient.setQueryData<MyLinkProfileData>([MYLINK_QUERY_KEY, userId], {
          ...previousData,
          links: [optimisticLink, ...(previousData.links || [])],
        });
      }

      return { previousData };
    },
    onError: (err, newLinkData, context) => {
      // 4. 실패 시 이전 데이터로 롤백
      if (context?.previousData && userId) {
        queryClient.setQueryData([MYLINK_QUERY_KEY, userId], context.previousData);
      }
    },
    onSettled: () => {
      // 5. 완료 후 서버 최신 데이터와 동기화
      if (userId) {
        queryClient.invalidateQueries({ queryKey: [MYLINK_QUERY_KEY, userId] });
      }
    },
  });
}

/**
 * 링크 수정 뮤테이션 훅 (낙관적 업데이트 적용)
 */
export function useEditLinkMutation(userId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      updates,
    }: {
      id: string;
      updates: Partial<Omit<LinkItem, "id">>;
    }) => {
      if (!userId) throw new Error("로그인이 필요합니다.");
      await updateLinkInFirestore(id, updates, userId);
    },
    onMutate: async ({ id, updates }) => {
      if (!userId) return;
      await queryClient.cancelQueries({ queryKey: [MYLINK_QUERY_KEY, userId] });

      const previousData = queryClient.getQueryData<MyLinkProfileData>([MYLINK_QUERY_KEY, userId]);

      if (previousData) {
        queryClient.setQueryData<MyLinkProfileData>([MYLINK_QUERY_KEY, userId], {
          ...previousData,
          links: previousData.links.map((link) =>
            link.id === id ? { ...link, ...updates } : link
          ),
        });
      }

      return { previousData };
    },
    onError: (err, variables, context) => {
      if (context?.previousData && userId) {
        queryClient.setQueryData([MYLINK_QUERY_KEY, userId], context.previousData);
      }
    },
    onSettled: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: [MYLINK_QUERY_KEY, userId] });
      }
    },
  });
}

/**
 * 링크 삭제 뮤테이션 훅 (낙관적 업데이트 적용)
 */
export function useDeleteLinkMutation(userId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      if (!userId) throw new Error("로그인이 필요합니다.");
      await deleteLinkFromFirestore(id, userId);
    },
    onMutate: async (id) => {
      if (!userId) return;
      await queryClient.cancelQueries({ queryKey: [MYLINK_QUERY_KEY, userId] });

      const previousData = queryClient.getQueryData<MyLinkProfileData>([MYLINK_QUERY_KEY, userId]);

      if (previousData) {
        queryClient.setQueryData<MyLinkProfileData>([MYLINK_QUERY_KEY, userId], {
          ...previousData,
          links: previousData.links.filter((link) => link.id !== id),
        });
      }

      return { previousData };
    },
    onError: (err, id, context) => {
      if (context?.previousData && userId) {
        queryClient.setQueryData([MYLINK_QUERY_KEY, userId], context.previousData);
      }
    },
    onSettled: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: [MYLINK_QUERY_KEY, userId] });
      }
    },
  });
}

/**
 * 프로필 수정 뮤테이션 훅 (낙관적 업데이트 적용)
 */
export function useUpdateProfileMutation(userId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      updatedProfile,
      updatedSocialLinks,
    }: {
      updatedProfile: UserProfile;
      updatedSocialLinks?: SocialLink[];
    }) => {
      if (!userId) throw new Error("로그인이 필요합니다.");
      await updateProfile(userId, updatedProfile, updatedSocialLinks);
    },
    onMutate: async ({ updatedProfile, updatedSocialLinks }) => {
      if (!userId) return;
      await queryClient.cancelQueries({ queryKey: [MYLINK_QUERY_KEY, userId] });

      const previousData = queryClient.getQueryData<MyLinkProfileData>([MYLINK_QUERY_KEY, userId]);

      if (previousData) {
        queryClient.setQueryData<MyLinkProfileData>([MYLINK_QUERY_KEY, userId], {
          ...previousData,
          profile: updatedProfile,
          socialLinks: updatedSocialLinks ?? previousData.socialLinks,
        });
      }

      return { previousData };
    },
    onError: (err, variables, context) => {
      if (context?.previousData && userId) {
        queryClient.setQueryData([MYLINK_QUERY_KEY, userId], context.previousData);
      }
    },
    onSettled: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: [MYLINK_QUERY_KEY, userId] });
      }
    },
  });
}

/**
 * 테마 변경 뮤테이션 훅 (낙관적 업데이트 적용)
 */
export function useUpdateThemeMutation(userId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (themeId: string) => {
      if (!userId) throw new Error("로그인이 필요합니다.");
      const current = queryClient.getQueryData<MyLinkProfileData>([MYLINK_QUERY_KEY, userId]);
      if (current) {
        const next = {
          ...current,
          profile: {
            ...current.profile,
            themeId,
          },
        };
        saveMyLinkData(next, userId);
      }
    },
    onMutate: async (themeId) => {
      if (!userId) return;
      await queryClient.cancelQueries({ queryKey: [MYLINK_QUERY_KEY, userId] });

      const previousData = queryClient.getQueryData<MyLinkProfileData>([MYLINK_QUERY_KEY, userId]);

      if (previousData) {
        queryClient.setQueryData<MyLinkProfileData>([MYLINK_QUERY_KEY, userId], {
          ...previousData,
          profile: {
            ...previousData.profile,
            themeId,
          },
        });
      }

      return { previousData };
    },
    onError: (err, themeId, context) => {
      if (context?.previousData && userId) {
        queryClient.setQueryData([MYLINK_QUERY_KEY, userId], context.previousData);
      }
    },
    onSettled: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: [MYLINK_QUERY_KEY, userId] });
      }
    },
  });
}

/**
 * 기본 Mock 데이터 리셋 뮤테이션 훅
 */
export function useResetDataMutation(userId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error("로그인이 필요합니다.");
      return resetToMockData(userId);
    },
    onMutate: async () => {
      if (!userId) return;
      await queryClient.cancelQueries({ queryKey: [MYLINK_QUERY_KEY, userId] });
      const previousData = queryClient.getQueryData<MyLinkProfileData>([MYLINK_QUERY_KEY, userId]);
      return { previousData };
    },
    onSuccess: (resetData) => {
      if (userId) {
        queryClient.setQueryData([MYLINK_QUERY_KEY, userId], resetData);
      }
    },
    onError: (err, variables, context) => {
      if (context?.previousData && userId) {
        queryClient.setQueryData([MYLINK_QUERY_KEY, userId], context.previousData);
      }
    },
    onSettled: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: [MYLINK_QUERY_KEY, userId] });
      }
    },
  });
}

/**
 * 빠른 수정 전체 저장 뮤테이션 훅
 */
export function useQuickEditMutation(userId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (newData: MyLinkProfileData) => {
      if (!userId) throw new Error("로그인이 필요합니다.");
      saveMyLinkData(newData, userId);
    },
    onMutate: async (newData) => {
      if (!userId) return;
      await queryClient.cancelQueries({ queryKey: [MYLINK_QUERY_KEY, userId] });
      const previousData = queryClient.getQueryData<MyLinkProfileData>([MYLINK_QUERY_KEY, userId]);
      queryClient.setQueryData([MYLINK_QUERY_KEY, userId], newData);
      return { previousData };
    },
    onError: (err, variables, context) => {
      if (context?.previousData && userId) {
        queryClient.setQueryData([MYLINK_QUERY_KEY, userId], context.previousData);
      }
    },
    onSettled: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: [MYLINK_QUERY_KEY, userId] });
      }
    },
  });
}
