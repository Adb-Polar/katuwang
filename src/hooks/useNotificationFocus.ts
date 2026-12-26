import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/**
 * The `?id=` a notification link carries. A list narrows itself to that one item
 * until `clearFocus()` drops the parameter and shows everything again.
 */
export function useNotificationFocus() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const focusId = searchParams.get("id");

  const clearFocus = useCallback(() => {
    const next = new URLSearchParams(searchParams.toString());
    next.delete("id");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [router, pathname, searchParams]);

  return { focusId, clearFocus };
}
