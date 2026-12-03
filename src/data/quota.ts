// 첫 영수증 내보내기만 무료로 이용할 수 있도록 저장과 실행을 직렬화한다.
export type ReceiptExportOutcome = "exported" | "cancelled" | "locked";

type ReceiptQuotaStorage = {
  readUsed: () => Promise<boolean>;
  markUsed: () => Promise<void>;
};

export function createReceiptQuota(storage: ReceiptQuotaStorage) {
  let used = false;
  let needsWrite = false;
  let write: Promise<void> | undefined;
  let queue = Promise.resolve();

  function persistUsed() {
    if (!needsWrite) return;
    write ??= Promise.resolve()
      .then(storage.markUsed)
      .then(() => {
        needsWrite = false;
      })
      .catch(() => {
        // The export already completed. Keep the in-memory lock and retry.
      })
      .finally(() => {
        write = undefined;
      });
    return write;
  }

  async function hasUsedFreeExport() {
    if (!used) return storage.readUsed();
    await persistUsed();
    return true;
  }

  function runExport(
    hasPaidAccess: () => boolean | Promise<boolean>,
    perform: () => Promise<boolean>,
  ): Promise<ReceiptExportOutcome> {
    const task = queue.then(async (): Promise<ReceiptExportOutcome> => {
      const paid = await hasPaidAccess();
      if (!paid && (await hasUsedFreeExport())) return "locked";
      if (!(await perform())) return "cancelled";
      if (!paid) {
        used = true;
        needsWrite = true;
        await persistUsed();
      }
      return "exported";
    });
    // Keep future attempts independent of a failed save or share.
    queue = task.then(
      () => undefined,
      () => undefined,
    );
    return task;
  }

  return { hasUsedFreeExport, runExport };
}
