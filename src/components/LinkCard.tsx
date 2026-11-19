"use client";

import React from "react";
import { LinkItem } from "@/types/link";
import { ThemeConfig } from "@/types/theme";
import { DynamicIcon } from "./DynamicIcon";
import { ChevronRight, Edit2, Trash2, Loader2 } from "lucide-react";

interface LinkCardProps {
  link: LinkItem;
  theme: ThemeConfig;
  onEdit?: (link: LinkItem) => void;
  onDelete?: (link: LinkItem) => void;
  /** 수정 다이얼로그가 이 카드에 대해 열려 있는 중 */
  isEditing?: boolean;
}

export function LinkCard({ link, theme, onEdit, onDelete, isEditing = false }: LinkCardProps) {
  const hasActions = onEdit || onDelete;

  return (
    <div className="relative group/card">
      <a
        href={link.url}
        target="_blank"
        rel="noopener noreferrer"
        title={link.title}
        className={`apple-press-scale group relative flex w-full items-center justify-between gap-3.5 rounded-2xl p-3.5 sm:p-4 transition-all duration-200 cursor-pointer ${theme.linkButtonClass} ${hasActions ? "pr-[88px]" : ""}`}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          {/* 아이콘 컨테이너 */}
          <div
            className={`flex size-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${theme.linkIconWrapperClass}`}
          >
            <DynamicIcon name={link.icon} className="size-5" />
          </div>

          {/* 텍스트 정보 */}
          <div className="flex flex-col min-w-0 text-left">
            <span
              className={`text-[15px] sm:text-[16px] font-semibold leading-snug tracking-tight truncate ${theme.linkTitleClass}`}
            >
              {link.title}
            </span>
            {link.description && (
              <span
                className={`text-[12px] sm:text-[13px] leading-tight truncate opacity-80 mt-0.5 ${theme.linkDescClass}`}
              >
                {link.description}
              </span>
            )}
          </div>
        </div>

        {/* 우측 네비게이션 화살표 */}
        <div className="shrink-0 pl-1 opacity-40 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0.5">
          <ChevronRight className="size-5" />
        </div>
      </a>

      {/* 수정 / 삭제 버튼 (항상 표시, 카드 우측에 절대 위치) */}
      {hasActions && (
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1 z-10">
          {onEdit && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (!isEditing) onEdit(link);
              }}
              disabled={isEditing}
              title={isEditing ? "수정 중..." : "링크 수정"}
              className={`flex size-8 items-center justify-center rounded-lg border shadow-xs transition-all duration-150 backdrop-blur-sm
                ${isEditing
                  ? "bg-amber-50 border-amber-300 text-amber-600 cursor-default"
                  : "bg-white/90 border-zinc-200 text-zinc-500 hover:bg-amber-50 hover:border-amber-300 hover:text-amber-600 disabled:opacity-50"
                }`}
            >
              {isEditing
                ? <Loader2 className="size-3.5 animate-spin text-amber-500" />
                : <Edit2 className="size-3.5 stroke-[2]" />
              }
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (!isEditing) onDelete(link);
              }}
              disabled={isEditing}
              title="링크 삭제"
              className="flex size-8 items-center justify-center rounded-lg bg-white/90 border border-zinc-200 text-zinc-500 shadow-xs hover:bg-red-50 hover:border-red-300 hover:text-red-600 transition-all duration-150 backdrop-blur-sm disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Trash2 className="size-3.5 stroke-[2]" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
