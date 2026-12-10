import { useState } from "react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

/**
 * Deletes `item` and then runs `onDone`. If the delete is refused, `onDone`
 * is skipped and `onError` gets the server's message (null when there is none),
 * so the failure is never silent.
 */
export async function runDelete<T>(
  run: (item: T) => Promise<unknown>,
  item: T,
  { onDone, onError }: { onDone?: (item: T) => void | Promise<void>; onError: (message: string | null) => void },
): Promise<void> {
  try {
    await run(item);
  } catch (error) {
    onError(error instanceof Error && error.message ? error.message : null);
    return;
  }
  await onDone?.(item);
}

/**
 * The confirm-then-delete flow of an admin list: `request(item)` opens the
 * dialog, `dialogProps` go onto `<ConfirmDialog>`, and a refused delete shows
 * an error toast. `pending` is the item awaiting confirmation.
 */
export function useConfirmDelete<T>({
  run,
  onDone,
}: {
  run: (item: T) => Promise<unknown>;
  onDone?: (item: T) => void | Promise<void>;
}) {
  const { t } = useI18n();
  const [pending, setPending] = useState<T | null>(null);
  return {
    request: (item: T) => setPending(item),
    pending,
    dialogProps: {
      open: pending !== null,
      onOpenChange: (open: boolean) => {
        if (!open) setPending(null);
      },
      onConfirm: () => {
        if (pending === null) return;
        const item = pending;
        setPending(null);
        return runDelete(run, item, {
          onDone,
          onError: (message) => toast.error(message ?? t("common.deleteFailed")),
        });
      },
    },
  };
}
