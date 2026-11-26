import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getUserByDisplayName, getLinksFromFirestore } from "@/lib/linkService";
import { PublicProfileView } from "@/components/PublicProfileView";

export const dynamic = "force-dynamic";

interface DynamicUserPageProps {
  params: Promise<{ displayName: string }>;
}

export async function generateMetadata({
  params,
}: DynamicUserPageProps): Promise<Metadata> {
  const { displayName } = await params;
  let decodedName = displayName;
  try {
    decodedName = decodeURIComponent(displayName);
  } catch {
    decodedName = displayName;
  }

  return {
    title: `${decodedName} | MyLink`,
    description: `${decodedName}님의 공식 프로필 및 링크 모음 허브입니다.`,
  };
}

export default async function DynamicUserPage({ params }: DynamicUserPageProps) {
  const { displayName } = await params;

  let decodedName = displayName;
  try {
    decodedName = decodeURIComponent(displayName);
  } catch {
    decodedName = displayName;
  }

  // 1. displayName(또는 username/handle)으로 Firestore 유저 검색
  const userData = await getUserByDisplayName(decodedName);

  // 2. 유저가 존재하지 않으면 404 페이지 렌더링
  if (!userData) {
    notFound();
  }

  // 3. Firestore users/{userId}/links 에서 활성화된 링크 목록 조회
  const rawLinks = await getLinksFromFirestore(userData.userId);
  const activeLinks = rawLinks.filter((l) => l.isActive);

  // 4. 프로필 카드 및 링크 목록 뷰 렌더링
  return (
    <PublicProfileView
      userId={userData.userId}
      profile={userData.profile}
      socialLinks={userData.socialLinks}
      links={activeLinks}
    />
  );
}
