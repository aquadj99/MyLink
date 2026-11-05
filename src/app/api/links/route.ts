import { NextResponse } from "next/server";
import { MOCK_LINKS, MOCK_PROFILE_DATA } from "@/data/mockData";
import { getLinksFromFirestore, addLinkToFirestore } from "@/lib/linkService";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const all = searchParams.get("all");

  try {
    const firestoreLinks = await getLinksFromFirestore();
    const sourceLinks = firestoreLinks.length > 0 ? firestoreLinks : MOCK_LINKS;

    const links = all === "true"
      ? sourceLinks
      : sourceLinks.filter((link) => link.isActive);

    return NextResponse.json({
      profile: MOCK_PROFILE_DATA.profile,
      socialLinks: MOCK_PROFILE_DATA.socialLinks,
      links,
      source: firestoreLinks.length > 0 ? "firestore" : "mock",
    });
  } catch (error: unknown) {
    console.error("API GET /api/links error:", error);
    const errorMessage = error instanceof Error ? error.message : "Failed to fetch from Firestore";
    return NextResponse.json(
      {
        profile: MOCK_PROFILE_DATA.profile,
        socialLinks: MOCK_PROFILE_DATA.socialLinks,
        links: MOCK_LINKS,
        error: errorMessage,
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    if (!body.title || !body.url) {
      return NextResponse.json(
        { error: "title and url are required fields" },
        { status: 400 }
      );
    }

    const newLink = await addLinkToFirestore({
      title: body.title,
      url: body.url,
      description: body.description,
      icon: body.icon || "Globe",
      isActive: body.isActive !== undefined ? body.isActive : true,
    });

    return NextResponse.json(
      { success: true, link: newLink, path: "users/anonymous/links" },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("API POST /api/links error:", error);
    const errorMessage = error instanceof Error ? error.message : "Failed to save link to Firestore";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
