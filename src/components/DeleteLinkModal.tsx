"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { LinkItem } from "@/types/link";
import { DynamicIcon } from "./DynamicIcon";
import { AlertTriangle, Trash2, Loader2 } from "lucide-react";

interface DeleteLinkModalProps {
  isOpen: boolean;
  onClose: () => void;
  link: LinkItem | null;
  onDeleteLink: (id: string) => Promise<void>;
}

export function DeleteLinkModal({
  isOpen,
  onClose,
  link,
  onDeleteLink,
}: DeleteLinkModalProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleClose = () => {
    if (isDeleting) return;
    setDeleteError(null);
    onClose();
  };

  const handleDelete = async () => {
    if (!link || isDeleting) return;
    setIsDeleting(true);
    setDeleteError(null);

    try {
      await onDeleteLink(link.id);
      onClose();
    } catch (err: unknown) {
      console.error("링크 삭제 실패:", err);
      const errorMessage =
        err instanceof Error ? err.message : "링크를 삭제하는 중 오류가 발생했습니다.";
      setDeleteError(errorMessage);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent
        className="sm:max-w-[400px] p-0 overflow-hidden rounded-[24px] border border-zinc-200/80 bg-white shadow-2xl"
        showCloseButton={false}
      >
        {/* 헤더 */}
        <div className="border-b border-zinc-100 bg-zinc-50/70 px-6 py-5">
          <DialogHeader className="gap-1.5 text-left">
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-full bg-red-100 text-red-600">
                <Trash2 className="size-4 stroke-[2.5]" />
              </span>
              <DialogTitle className="text-[18px] font-semibold tracking-tight text-[#1d1d1f]">
                정말 삭제하시겠습니까?
              </DialogTitle>
            </div>
            <DialogDescription className="sr-only">
              링크 삭제 확인 모달
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* 본문 */}
        <div className="px-6 py-5 space-y-4">
          {/* 삭제 대상 링크 표시 */}
          <div>
            <p className="text-[12px] font-semibold text-zinc-500 mb-2 uppercase tracking-wide">
              삭제할 링크
            </p>
            <div className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white border border-zinc-200 shadow-xs">
                <DynamicIcon name={link?.icon ?? "Globe"} className="size-4.5 text-zinc-600" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[14px] font-semibold text-zinc-900 truncate">
                  {link?.title ?? ""}
                </span>
                {link?.description && (
                  <span className="text-[12px] text-zinc-500 truncate mt-0.5">
                    {link.description}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* 경고 메시지 */}
          <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-3">
            <AlertTriangle className="size-4 shrink-0 text-red-600 mt-0.5" />
            <p className="text-[13px] font-semibold text-red-600 leading-snug">
              이 작업은 되돌릴 수 없습니다.
            </p>
          </div>

          {/* 삭제 실패 에러 메시지 */}
          {deleteError && (
            <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-3 text-[12px] font-medium text-red-600 animate-in fade-in duration-150">
              <span>{deleteError}</span>
            </div>
          )}
        </div>

        {/* 푸터 버튼 */}
        <div className="flex items-center justify-end gap-2 border-t border-zinc-100 bg-zinc-50/70 px-6 py-4">
          <button
            type="button"
            onClick={handleClose}
            disabled={isDeleting}
            className="apple-press-scale rounded-full border border-zinc-200 bg-white px-4 py-2 text-[13px] font-medium text-zinc-600 hover:bg-zinc-100 transition-colors disabled:opacity-50"
          >
            취소
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            className="apple-press-scale flex items-center gap-1.5 rounded-full bg-red-600 px-5 py-2 text-[13px] font-semibold text-white shadow-sm hover:bg-red-700 transition-colors disabled:opacity-60"
          >
            {isDeleting ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                <span>삭제 중...</span>
              </>
            ) : (
              <>
                <Trash2 className="size-3.5 stroke-[2.5]" />
                <span>삭제하기</span>
              </>
            )}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
