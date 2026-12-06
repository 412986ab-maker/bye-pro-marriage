"use client";

import { useState, useTransition } from "react";

import { unblockMemberAction } from "./actions";

type BlockedMemberEntry = {
  target_membership_code: string;
  blocked_at: string;
};

export function MemberBlocksManager({
  initialBlocks,
}: {
  initialBlocks: BlockedMemberEntry[] | null;
}) {
  const [blocks, setBlocks] = useState(initialBlocks ?? []);
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  function unblock(targetMembershipCode: string) {
    const approved = window.confirm(
      "فك الحظر لا يعيد أي طلب أو محادثة أو إذن صور سابق تلقائياً. هل تريد المتابعة؟",
    );
    if (!approved) return;

    startTransition(async () => {
      const result = await unblockMemberAction(targetMembershipCode);
      setMessage(result.message);
      if (result.ok) {
        setBlocks((current) =>
          current.filter((entry) => entry.target_membership_code !== targetMembershipCode),
        );
      }
    });
  }

  return (
    <section className="member-blocks-panel" aria-labelledby="member-blocks-title">
      <div>
        <p className="eyebrow">الخصوصية والأمان</p>
        <h2 id="member-blocks-title">الأعضاء المحظورون</h2>
      </div>
      <p className="member-blocks-intro">
        تظهر هنا الحظرات التي أنشأتها أنت فقط. لا تكشف القائمة من قام بحظرك أو سجلات الأعضاء الآخرين.
      </p>
      {initialBlocks === null ? (
        <p className="member-blocks-message" role="status">
          تعذر تحميل قائمة الحظر حالياً. أعد تحميل الصفحة للمحاولة مجدداً.
        </p>
      ) : blocks.length === 0 ? (
        <p className="member-blocks-message">لا يوجد أعضاء في قائمة الحظر حالياً.</p>
      ) : (
        <div className="member-blocks-list">
          {blocks.map((block) => (
            <div className="member-block-row" key={block.target_membership_code}>
              <div className="member-block-label">
                <strong dir="ltr">{block.target_membership_code}</strong>
                <small>
                  {new Intl.DateTimeFormat("ar", { dateStyle: "medium" }).format(
                    new Date(block.blocked_at),
                  )}
                </small>
              </div>
              <button
                type="button"
                onClick={() => unblock(block.target_membership_code)}
                disabled={isPending}
              >
                {isPending ? "جارٍ..." : "فك الحظر"}
              </button>
            </div>
          ))}
        </div>
      )}
      {message ? (
        <p className="member-blocks-message" role="status" aria-live="polite">
          {message}
        </p>
      ) : null}
    </section>
  );
}
