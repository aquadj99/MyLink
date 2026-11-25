import { MOCK_LINKS, MOCK_PROFILE_DATA } from "@/data/mockData";
import { LinkItem, MyLinkProfileData, UserProfile, SocialLink } from "@/types/link";
import { db } from "@/lib/firebase";
import {
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  serverTimestamp,
  doc,
  deleteDoc,
  updateDoc,
  getDoc,
  setDoc,
} from "firebase/firestore";

export const LOCAL_STORAGE_KEY = "mylink_profile_data";

/**
 * 특정 유저의 Firestore 문서 경로 반환: users/{userId}
 */
export function getUserDocPath(userId: string = "anonymous"): string {
  return `users/${userId}`;
}

/**
 * 특정 유저의 Firestore 링크 컬렉션 경로 반환: users/{userId}/links
 */
export function getUserLinksPath(userId: string = "anonymous"): string {
  return `users/${userId}/links`;
}

/**
 * 특정 유저의 Firestore 문서 참조 반환: doc(db, "users", userId)
 */
export function getUserDocRef(userId: string = "anonymous") {
  return doc(db, "users", userId);
}

/**
 * 특정 유저의 Firestore 컬렉션 참조를 생성합니다: collection(db, "users", userId, "links")
 */
export function getUserLinksCollection(userId: string = "anonymous") {
  return collection(db, "users", userId, "links");
}

/**
 * Firestore Timestamp 또는 다양한 날짜 형식을 ISO 문자열로 변환합니다.
 */
export function parseDateToIso(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === "object" && value !== null) {
    if ("toDate" in value && typeof (value as { toDate: () => Date }).toDate === "function") {
      return (value as { toDate: () => Date }).toDate().toISOString();
    }
    if ("seconds" in value && typeof (value as { seconds: number }).seconds === "number") {
      return new Date((value as { seconds: number }).seconds * 1000).toISOString();
    }
  }
  if (typeof value === "string") {
    return value;
  }
  if (typeof value === "number") {
    return new Date(value).toISOString();
  }
  return null;
}

/**
 * 날짜 값을 밀리초 단위 숫자로 변환합니다 (정렬용).
 */
export function getTimestampValue(value: unknown): number {
  if (!value) return 0;
  if (typeof value === "object" && value !== null) {
    if ("toDate" in value && typeof (value as { toDate: () => Date }).toDate === "function") {
      return (value as { toDate: () => Date }).toDate().getTime();
    }
    if ("seconds" in value && typeof (value as { seconds: number }).seconds === "number") {
      return (value as { seconds: number }).seconds * 1000;
    }
  }
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return isNaN(parsed) ? 0 : parsed;
  }
  if (typeof value === "number") {
    return value;
  }
  return 0;
}

/**
 * links 배열을 createdAt / createdat 기준 최신순(내림차순)으로 정렬합니다.
 */
export function sortLinksByLatest(links: LinkItem[]): LinkItem[] {
  return [...links].sort((a, b) => {
    const timeA = getTimestampValue(a.createdAt ?? a.createdat);
    const timeB = getTimestampValue(b.createdAt ?? b.createdat);
    return timeB - timeA;
  });
}

/**
 * Firestore (users/{userId}) 문서에서 유저 프로필 정보를 가져옵니다.
 */
export async function getUserProfileFromFirestore(userId: string): Promise<UserProfile | null> {
  try {
    const userDocSnap = await getDoc(getUserDocRef(userId));
    if (userDocSnap.exists()) {
      const data = userDocSnap.data();
      return {
        handle: (data.handle || userId.slice(0, 8)).replace(/^@/, ""),
        displayName: data.displayName || data.name || "사용자",
        bio: data.bio || "",
        avatarUrl: data.avatarUrl || data.photoURL || "",
        themeId: data.themeId || "apple-modern",
      };
    }
    return null;
  } catch (error) {
    console.error(`users/${userId} 유저 프로필 조회 실패:`, error);
    return null;
  }
}

/**
 * Firestore (users/{userId}) 문서에 유저 프로필 및 계정 정보를 저장/동기화합니다.
 */
export async function saveUserProfileToFirestore(
  userId: string,
  profile: Partial<UserProfile>,
  authUserData?: { email?: string | null; displayName?: string | null; photoURL?: string | null },
  socialLinks?: SocialLink[]
): Promise<void> {
  try {
    const userDoc = getUserDocRef(userId);
    const cleanData: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };

    if (profile.displayName !== undefined) cleanData.displayName = profile.displayName.trim();
    if (profile.handle !== undefined) cleanData.handle = profile.handle.replace(/^@/, "").trim();
    if (profile.bio !== undefined) cleanData.bio = profile.bio.trim();
    if (profile.avatarUrl !== undefined) cleanData.avatarUrl = profile.avatarUrl.trim();
    if (profile.themeId !== undefined) cleanData.themeId = profile.themeId;

    if (socialLinks !== undefined) {
      cleanData.socialLinks = socialLinks;
    }

    if (authUserData) {
      if (authUserData.email) cleanData.email = authUserData.email;
      if (authUserData.displayName && !profile.displayName) cleanData.displayName = authUserData.displayName;
      if (authUserData.photoURL && !profile.avatarUrl) cleanData.avatarUrl = authUserData.photoURL;
      cleanData.uid = userId;
    }

    await setDoc(userDoc, cleanData, { merge: true });
  } catch (error) {
    console.error(`users/${userId} 프로필 정보 저장 실패:`, error);
    throw error;
  }
}

/**
 * 신규 링크를 Firestore (users/{userId}/links) 컬렉션에 추가합니다.
 * @param newLinkData 추가할 링크 데이터 (id 제외)
 * @param userId 사용자 UID (기본값: anonymous)
 * @returns 생성된 문서 id를 포함한 LinkItem 객체
 */
export async function addLinkToFirestore(
  newLinkData: Omit<LinkItem, "id">,
  userId: string = "anonymous"
): Promise<LinkItem> {
  const linksCol = getUserLinksCollection(userId);
  const currentIso = new Date().toISOString();

  // Firestore는 undefined 필드 저장을 거부하므로 데이터 정제
  const docData: Record<string, unknown> = {
    title: newLinkData.title.trim(),
    url: newLinkData.url.trim(),
    isActive: newLinkData.isActive ?? true,
    createdAt: serverTimestamp(),
    createdat: serverTimestamp(),
  };

  if (newLinkData.icon) {
    docData.icon = newLinkData.icon;
  }
  if (newLinkData.description !== undefined && newLinkData.description.trim() !== "") {
    docData.description = newLinkData.description.trim();
  }

  // Firestore에 문서 추가
  const docRef = await addDoc(linksCol, docData);

  const createdLink: LinkItem = {
    id: docRef.id,
    title: newLinkData.title.trim(),
    url: newLinkData.url.trim(),
    icon: newLinkData.icon,
    description: newLinkData.description?.trim(),
    isActive: newLinkData.isActive ?? true,
    createdAt: currentIso,
    createdat: currentIso,
  };

  // 로컬스토리지 캐시 동기화 (유저별 키 분리)
  if (typeof window !== "undefined") {
    try {
      const storageKey = `${LOCAL_STORAGE_KEY}_${userId}`;
      const rawData = localStorage.getItem(storageKey);
      if (rawData) {
        const parsed: MyLinkProfileData = JSON.parse(rawData);
        const updatedLinks = sortLinksByLatest([createdLink, ...(parsed.links || [])]);
        localStorage.setItem(
          storageKey,
          JSON.stringify({ ...parsed, links: updatedLinks })
        );
      }
    } catch (e) {
      console.warn("로컬스토리지 캐시 동기화 실패 (무시됨):", e);
    }
  }

  return createdLink;
}

/**
 * Firestore (users/{userId}/links) 컬렉션에서 등록된 링크 목록을 최신순으로 불러옵니다.
 * @param userId 사용자 UID (기본값: anonymous)
 */
export async function getLinksFromFirestore(userId: string = "anonymous"): Promise<LinkItem[]> {
  try {
    const linksCol = getUserLinksCollection(userId);
    let snapshot;

    // 1차 시도: createdAt 내림차순 정렬 쿼리
    try {
      const q = query(linksCol, orderBy("createdAt", "desc"));
      snapshot = await getDocs(q);
    } catch {
      // 2차 시도: 소문자 createdat 내림차순 정렬 쿼리
      try {
        const q2 = query(linksCol, orderBy("createdat", "desc"));
        snapshot = await getDocs(q2);
      } catch {
        // 3차 시도: 단일 필드 인덱스 미생성 대비 컬렉션 전체 조회
        snapshot = await getDocs(linksCol);
      }
    }

    if (snapshot.empty) {
      return [];
    }

    const items: LinkItem[] = snapshot.docs.map((docSnap) => {
      const d = docSnap.data();
      const rawCreatedAt = d.createdAt ?? d.createdat;
      const isoCreatedAt = parseDateToIso(rawCreatedAt);

      return {
        id: docSnap.id,
        title: d.title || "",
        url: d.url || "",
        icon: d.icon || "Globe",
        description: d.description || undefined,
        isActive: d.isActive !== undefined ? d.isActive : true,
        createdAt: isoCreatedAt,
        createdat: isoCreatedAt,
      };
    });

    return sortLinksByLatest(items);
  } catch (error) {
    console.error(`Firestore 링크 목록 조회 중 오류 발생 (users/${userId}/links):`, error);
    return [];
  }
}

/**
 * Firestore (users/{userId}/links) 컬렉션에서 문서를 삭제합니다.
 */
export async function deleteLinkFromFirestore(id: string, userId: string = "anonymous"): Promise<void> {
  const docRef = doc(db, "users", userId, "links", id);
  await deleteDoc(docRef);
}

/**
 * Firestore (users/{userId}/links) 컬렉션의 문서를 수정합니다.
 */
export async function updateLinkInFirestore(
  id: string,
  updates: Partial<Omit<LinkItem, "id">>,
  userId: string = "anonymous"
): Promise<void> {
  const docRef = doc(db, "users", userId, "links", id);
  const cleanUpdates: Record<string, unknown> = {};

  if (updates.title !== undefined) cleanUpdates.title = updates.title;
  if (updates.url !== undefined) cleanUpdates.url = updates.url;
  if (updates.icon !== undefined) cleanUpdates.icon = updates.icon;
  if (updates.description !== undefined) cleanUpdates.description = updates.description;
  if (updates.isActive !== undefined) cleanUpdates.isActive = updates.isActive;

  await updateDoc(docRef, cleanUpdates);
}

/**
 * 전체 프로필 및 링크 데이터를 받아옵니다.
 * 1. users/{userId} 문서에서 프로필 정보(이름, 핸들, 소개글, 테마 등)를 조회합니다.
 * 2. users/{userId}/links 컬렉션에서 링크 목록을 최신순으로 조회합니다.
 */
export async function getMyLinkData(userId: string = "anonymous"): Promise<MyLinkProfileData> {
  let profileData: MyLinkProfileData = {
    ...MOCK_PROFILE_DATA,
    links: [],
  };

  const storageKey = `${LOCAL_STORAGE_KEY}_${userId}`;

  if (typeof window !== "undefined") {
    try {
      const rawData = localStorage.getItem(storageKey);
      if (rawData) {
        profileData = JSON.parse(rawData);
      }
    } catch (error) {
      console.error("Failed to load data from localStorage:", error);
    }
  }

  // 1. Firestore 연동: users/{userId} 에서 유저 정보 확인
  try {
    const userDocSnap = await getDoc(getUserDocRef(userId));
    if (userDocSnap.exists()) {
      const data = userDocSnap.data();
      profileData.profile = {
        ...profileData.profile,
        handle: (data.handle || profileData.profile.handle || userId.slice(0, 8)).replace(/^@/, ""),
        displayName: data.displayName || data.name || profileData.profile.displayName,
        bio: data.bio !== undefined ? data.bio : profileData.profile.bio,
        avatarUrl: data.avatarUrl || data.photoURL || profileData.profile.avatarUrl,
        themeId: data.themeId || profileData.profile.themeId,
      };
      if (data.socialLinks && Array.isArray(data.socialLinks) && data.socialLinks.length > 0) {
        profileData.socialLinks = data.socialLinks;
      }
    }
  } catch (err) {
    console.warn(`users/${userId} 프로필 불러오기 실패 (기본값 유지):`, err);
  }

  // 2. Firestore 연동: users/{userId}/links 에서 링크 확인 및 최신순 정렬 반영
  try {
    const firestoreLinks = await getLinksFromFirestore(userId);
    profileData = {
      ...profileData,
      links: firestoreLinks,
    };
    if (typeof window !== "undefined") {
      localStorage.setItem(storageKey, JSON.stringify(profileData));
    }
  } catch (error) {
    console.warn("Firestore에서 링크를 불러오지 못해 로컬 데이터를 유지합니다:", error);
  }

  return profileData;
}

/**
 * 로컬스토리지 및 Firestore에 변경된 프로필 및 링크 데이터를 저장합니다.
 */
export function saveMyLinkData(data: MyLinkProfileData, userId: string = "anonymous"): boolean {
  if (typeof window === "undefined") return false;

  try {
    const storageKey = `${LOCAL_STORAGE_KEY}_${userId}`;
    localStorage.setItem(storageKey, JSON.stringify(data));

    // Firestore users/{userId} 에도 비동기적으로 프로필 동기화
    if (userId !== "anonymous") {
      saveUserProfileToFirestore(userId, data.profile, undefined, data.socialLinks).catch((err) =>
        console.warn("Firestore 프로필 동기화 오류 (비동기):", err)
      );
    }

    return true;
  } catch (error) {
    console.error("Failed to save data to localStorage:", error);
    return false;
  }
}

/**
 * 유저 프로필 및 소셜 링크 정보를 Firestore와 로컬스토리지에 저장/동기화합니다.
 */
export async function updateProfile(
  userId: string,
  updatedProfile: UserProfile,
  updatedSocialLinks?: SocialLink[]
): Promise<void> {
  const sanitizedProfile: UserProfile = {
    ...updatedProfile,
    handle: updatedProfile.handle.replace(/^@/, "").trim(),
    displayName: updatedProfile.displayName.trim(),
    bio: updatedProfile.bio.trim(),
    avatarUrl: updatedProfile.avatarUrl.trim(),
  };

  // 1. Firestore users/{userId} 문서 업데이트
  await saveUserProfileToFirestore(userId, sanitizedProfile, undefined, updatedSocialLinks);

  // 2. 로컬스토리지 캐시 동기화
  if (typeof window !== "undefined") {
    try {
      const storageKey = `${LOCAL_STORAGE_KEY}_${userId}`;
      const rawData = localStorage.getItem(storageKey);
      if (rawData) {
        const parsed: MyLinkProfileData = JSON.parse(rawData);
        const nextData: MyLinkProfileData = {
          ...parsed,
          profile: sanitizedProfile,
          socialLinks: updatedSocialLinks ?? parsed.socialLinks,
        };
        localStorage.setItem(storageKey, JSON.stringify(nextData));
      }
    } catch (e) {
      console.warn("로컬스토리지 프로필 캐시 동기화 실패:", e);
    }
  }
}

/**
 * 로컬스토리지 데이터를 기본 Mock 더미 데이터로 리셋합니다.
 */
export function resetToMockData(userId: string = "anonymous"): MyLinkProfileData {
  const storageKey = `${LOCAL_STORAGE_KEY}_${userId}`;
  if (typeof window !== "undefined") {
    localStorage.setItem(storageKey, JSON.stringify(MOCK_PROFILE_DATA));
  }
  return MOCK_PROFILE_DATA;
}
