import { MOCK_LINKS, MOCK_PROFILE_DATA } from "@/data/mockData";
import { LinkItem, MyLinkProfileData } from "@/types/link";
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
} from "firebase/firestore";

export const LOCAL_STORAGE_KEY = "mylink_profile_data";

/**
 * Firestore 익명 사용자 링크 컬렉션 경로: users/anonymous/links
 */
export const FIRESTORE_LINKS_PATH = "users/anonymous/links" as const;
export const FIRESTORE_COLLECTION_PARTS = ["users", "anonymous", "links"] as const;

/**
 * Firestore 컬렉션 참조를 생성합니다.
 */
export function getAnonymousLinksCollection() {
  return collection(db, FIRESTORE_COLLECTION_PARTS[0], FIRESTORE_COLLECTION_PARTS[1], FIRESTORE_COLLECTION_PARTS[2]);
}

/**
 * 신규 링크를 Firestore (users/anonymous/links) 컬렉션에 추가합니다.
 * @param newLinkData 추가할 링크 데이터 (id 제외)
 * @returns 생성된 문서 id를 포함한 LinkItem 객체
 */
export async function addLinkToFirestore(
  newLinkData: Omit<LinkItem, "id">
): Promise<LinkItem> {
  const linksCol = getAnonymousLinksCollection();

  // Firestore는 undefined 필드 저장을 거부하므로 데이터 정제
  const docData: Record<string, unknown> = {
    title: newLinkData.title.trim(),
    url: newLinkData.url.trim(),
    isActive: newLinkData.isActive ?? true,
    createdAt: serverTimestamp(),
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
    createdAt: new Date().toISOString(),
  };

  // 로컬스토리지 캐시 동기화
  if (typeof window !== "undefined") {
    try {
      const rawData = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (rawData) {
        const parsed: MyLinkProfileData = JSON.parse(rawData);
        const updatedLinks = [createdLink, ...(parsed.links || [])];
        localStorage.setItem(
          LOCAL_STORAGE_KEY,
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
 * Firestore (users/anonymous/links) 컬렉션에서 등록된 링크 목록을 불러옵니다.
 */
export async function getLinksFromFirestore(): Promise<LinkItem[]> {
  try {
    const linksCol = getAnonymousLinksCollection();
    let snapshot;

    try {
      const q = query(linksCol, orderBy("createdAt", "desc"));
      snapshot = await getDocs(q);
    } catch {
      // index가 없거나 이전 문서에 createdAt 필드가 없을 경우 대비
      snapshot = await getDocs(linksCol);
    }

    if (snapshot.empty) {
      return [];
    }

    return snapshot.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        title: d.title || "",
        url: d.url || "",
        icon: d.icon || "Globe",
        description: d.description || undefined,
        isActive: d.isActive !== undefined ? d.isActive : true,
        createdAt: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : d.createdAt,
      };
    });
  } catch (error) {
    console.error("Firestore 링크 목록 조회 중 오류 발생:", error);
    return [];
  }
}

/**
 * Firestore (users/anonymous/links) 컬렉션에서 문서를 삭제합니다.
 */
export async function deleteLinkFromFirestore(id: string): Promise<void> {
  const docRef = doc(db, FIRESTORE_COLLECTION_PARTS[0], FIRESTORE_COLLECTION_PARTS[1], FIRESTORE_COLLECTION_PARTS[2], id);
  await deleteDoc(docRef);
}

/**
 * Firestore (users/anonymous/links) 컬렉션의 문서를 수정합니다.
 */
export async function updateLinkInFirestore(
  id: string,
  updates: Partial<Omit<LinkItem, "id">>
): Promise<void> {
  const docRef = doc(db, FIRESTORE_COLLECTION_PARTS[0], FIRESTORE_COLLECTION_PARTS[1], FIRESTORE_COLLECTION_PARTS[2], id);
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
 * - Firestore(users/anonymous/links)에 저장된 링크가 있으면 해당 목록을 우선적으로 반영합니다.
 * - Firestore 데이터가 없으면 로컬 스토리지 또는 Mock 데이터를 안전하게 반환합니다.
 */
export async function getMyLinkData(): Promise<MyLinkProfileData> {
  let profileData: MyLinkProfileData = MOCK_PROFILE_DATA;

  if (typeof window !== "undefined") {
    try {
      const rawData = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (!rawData) {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(MOCK_PROFILE_DATA));
      } else {
        profileData = JSON.parse(rawData);
      }
    } catch (error) {
      console.error("Failed to load data from localStorage:", error);
    }
  }

  // Firestore 연동: users/anonymous/links 에서 링크 확인
  try {
    const firestoreLinks = await getLinksFromFirestore();
    if (firestoreLinks.length > 0) {
      profileData = {
        ...profileData,
        links: firestoreLinks,
      };
      if (typeof window !== "undefined") {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(profileData));
      }
    }
  } catch (error) {
    console.warn("Firestore에서 링크를 불러오지 못해 로컬 데이터를 유지합니다:", error);
  }

  return profileData;
}

/**
 * 링크 목록 데이터만 필터링하여 받아옵니다.
 * @param onlyActive true일 경우 활성화된(isActive === true) 링크만 필터링하여 반환합니다. (기본값: true)
 */
export async function getLinks(onlyActive: boolean = true): Promise<LinkItem[]> {
  const data = await getMyLinkData();
  const links = data.links || MOCK_LINKS;

  if (onlyActive) {
    return links.filter((link) => link.isActive);
  }

  return links;
}

/**
 * 로컬스토리지에 변경된 프로필 및 링크 데이터를 저장합니다.
 */
export function saveMyLinkData(data: MyLinkProfileData): boolean {
  if (typeof window === "undefined") return false;

  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (error) {
    console.error("Failed to save data to localStorage:", error);
    return false;
  }
}

/**
 * 로컬스토리지 데이터를 기본 Mock 더미 데이터로 리셋합니다.
 */
export function resetToMockData(): MyLinkProfileData {
  if (typeof window !== "undefined") {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(MOCK_PROFILE_DATA));
  }
  return MOCK_PROFILE_DATA;
}
