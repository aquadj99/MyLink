"use client";

import React, { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 1000 * 60 * 2, // 2분 동안 캐시 신선 유지
            gcTime: 1000 * 60 * 10, // 10분 동안 미사용 캐시 보존
            refetchOnWindowFocus: false, // 윈도우 포커스 시 불필요한 중복 네트워크 요청 방지
            retry: 1,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
