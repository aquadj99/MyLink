import Link from "next/link";
import { UserX, Home, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-between bg-[#fbfbfd] text-[#1d1d1f] font-sans px-4 py-8">
      {/* 상단 간이 헤더 */}
      <header className="w-full max-w-4xl flex items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-bold text-[17px] text-[#1d1d1f]"
        >
          <span className="flex size-8 items-center justify-center rounded-xl bg-[#0066cc] text-white font-bold text-xs shadow-xs">
            M
          </span>
          <span>MyLink</span>
        </Link>

        <Link
          href="/"
          className="apple-press-scale inline-flex items-center gap-1.5 text-[13px] font-medium text-zinc-600 hover:text-zinc-900 transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          <span>홈으로</span>
        </Link>
      </header>

      {/* 중앙 404 안내 카드 */}
      <main className="flex-1 flex items-center justify-center py-12">
        <div className="w-full max-w-[480px] rounded-[32px] border border-black/10 bg-white/95 p-8 sm:p-10 shadow-xl backdrop-blur-xl text-center animate-in fade-in zoom-in-95 duration-200">
          {/* 아이콘 */}
          <div className="mx-auto mb-5 flex size-20 items-center justify-center rounded-3xl bg-red-50 text-red-500 border border-red-100 shadow-sm">
            <UserX className="size-10 stroke-[1.8]" />
          </div>

          {/* 404 뱃지 */}
          <div className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-3 py-1 text-[12px] font-mono font-semibold text-zinc-600 mb-3">
            404 NOT FOUND
          </div>

          {/* 타이틀 및 안내 */}
          <h1 className="text-[24px] sm:text-[26px] font-bold text-[#1d1d1f] tracking-tight">
            사용자를 찾을 수 없습니다
          </h1>
          <p className="mt-3 text-[14px] sm:text-[15px] text-zinc-600 leading-relaxed">
            요청하신 사용자 프로필 페이지가 존재하지 않거나,
            <br />
            주소(username / displayName)가 올바르지 않습니다.
          </p>

          {/* 추천 행동 버튼들 */}
          <div className="mt-8 space-y-2.5">
            <Link
              href="/"
              className="apple-press-scale flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0066cc] hover:bg-[#0071e3] py-3.5 px-5 text-[14px] font-semibold text-white shadow-md shadow-blue-500/15 transition-all"
            >
              <Home className="size-4" />
              <span>홈으로 돌아가기</span>
            </Link>

            <div className="rounded-xl bg-zinc-50 border border-zinc-100 p-3 text-[12px] text-zinc-500 text-center">
              주소의 대소문자나 철자를 다시 한번 확인해보세요.
            </div>
          </div>
        </div>
      </main>

      {/* 하단 푸터 */}
      <footer className="w-full text-center text-[12px] text-zinc-400">
        <span>Powered by <strong>MyLink</strong></span>
      </footer>
    </div>
  );
}
