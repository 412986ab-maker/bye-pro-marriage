import Link from "next/link";
import { redirect } from "next/navigation";

import { getSupabasePublicConfig } from "../../lib/supabase/config";
import { createClient } from "../../lib/supabase/server";
import { signOutAction } from "./actions";
import { ChangeEmailForm } from "../_components/change-email-form";
import { CopyMembershipCode } from "../_components/copy-membership-code";
import { ProfileEditor } from "./profile-editor";
import { NationalityEditor } from "./nationality-editor";
import { MemberBlocksManager } from "./member-blocks-manager";

type BlockedMemberEntry = {
  target_membership_code: string;
  blocked_at: string;
};

type AccountResponse = {
  data?: {
    account?: {
      status?: string;
      created_at?: string;
    };
    membership_code?: string;
    profile?: {
      display_name: string | null;
      profile_status: string;
      updated_at: string;
    };
  };
};

const accountStatusLabels: Record<string, string> = {
  active: "نشط",
  restricted: "مقيّد",
  suspended: "موقوف",
  closed: "مغلق"
};

export default async function AccountPage() {
  const config = getSupabasePublicConfig();
  if (!config) redirect("/login");

  const supabase = await createClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();

  if (claimsError || !claimsData?.claims) redirect("/login");

  const currentEmail = typeof claimsData.claims.email === "string"
    ? claimsData.claims.email
    : "";

  const { data: authUserData } = await supabase.auth.getUser();
  const savedNationality = authUserData.user?.user_metadata?.nationality_country_code;
  const initialNationalityCode = typeof savedNationality === "string"
    ? savedNationality
    : null;

  // getClaims validates the JWT before the access token is used for the RLS API call.
  const { data: sessionData } = await supabase.auth.getSession();
  const accessToken = sessionData.session?.access_token;
  if (!accessToken) redirect("/login");

  const response = await fetch(
    `${config.url.replace(/\/+$/, "")}/functions/v1/api-v1/me`,
    {
      cache: "no-store",
      headers: {
        apikey: config.publishableKey,
        Authorization: `Bearer ${accessToken}`
      }
    }
  ).catch(() => null);

  if (response?.status === 401) redirect("/login");

  let accountData: AccountResponse | null = null;
  if (response?.ok) {
    accountData = (await response.json()) as AccountResponse;
  }

  const profileResponse = await fetch(
    `${config.url.replace(/\/+$/, "")}/functions/v1/api-v1/me/profile`,
    {
      cache: "no-store",
      headers: {
        apikey: config.publishableKey,
        Authorization: `Bearer ${accessToken}`,
      },
    },
  ).catch(() => null);

  let ownProfile: NonNullable<AccountResponse["data"]>["profile"] | undefined;
  if (profileResponse?.ok) {
    const profileBody = await profileResponse.json() as { data?: { profile?: NonNullable<AccountResponse["data"]>["profile"] } };
    ownProfile = profileBody.data?.profile;
  }

  const blocksResponse = await fetch(
    `${config.url.replace(/\/+$/, "")}/functions/v1/api-v1/me/blocks`,
    {
      cache: "no-store",
      headers: {
        apikey: config.publishableKey,
        Authorization: `Bearer ${accessToken}`,
      },
    },
  ).catch(() => null);

  let ownBlocks: BlockedMemberEntry[] | null = null;
  if (blocksResponse?.ok) {
    const blocksBody = await blocksResponse.json() as { data?: { blocks?: unknown } };
    if (Array.isArray(blocksBody.data?.blocks)) {
      ownBlocks = blocksBody.data.blocks.filter((entry): entry is BlockedMemberEntry =>
        typeof entry === "object" &&
        entry !== null &&
        typeof (entry as BlockedMemberEntry).target_membership_code === "string" &&
        typeof (entry as BlockedMemberEntry).blocked_at === "string"
      );
    }
  }

  const status = accountData?.data?.account?.status;
  const membershipCode = accountData?.data?.membership_code;
  const createdAt = accountData?.data?.account?.created_at;

  return (
    <main className="account-page site-shell">
      <header className="account-header">
        <a className="brand" href="/">
          <span className="brand-mark" aria-hidden="true">م</span>
          <span className="brand-name">
            <strong>ميثاق للزواج</strong>
            <small>مساحة حسابك</small>
          </span>
        </a>
        <form action={signOutAction}>
          <button className="secondary-action" type="submit">تسجيل الخروج</button>
        </form>
      </header>

      <section className="account-panel">
        <p className="eyebrow">حسابك</p>
        <h1>أهلاً بك.</h1>
        {!accountData?.data ? (
          <div className="auth-message" role="status">
            تعذر الوصول إلى خدمة الحساب حالياً. تأكد من تشغيل Edge Function
            وربط بيئة Supabase، ثم أعد تحميل الصفحة.
          </div>
        ) : (
          <>
            <div className="account-data-grid">
              <div className="account-data-item">
                <span>حالة الحساب</span>
                <strong>{accountStatusLabels[status ?? ""] ?? "غير محددة"}</strong>
              </div>
              <div className="account-data-item">
                <span>تاريخ إنشاء الحساب</span>
                <strong>
                  {createdAt
                    ? new Intl.DateTimeFormat("ar", {
                        dateStyle: "medium",
                        timeZone: "UTC"
                      }).format(new Date(createdAt))
                    : "—"}
                </strong>
              </div>
            </div>
            <div className="membership-code-panel">
              <span>رمز عضويتك الدائم</span>
              <CopyMembershipCode code={membershipCode ?? ""} />
              <small>احتفظ به للتعريف بحسابك والدعم. لا تستخدمه لتسجيل الدخول.</small>
            </div>
          </>
        )}
        <NationalityEditor initialCode={initialNationalityCode} />
        {ownProfile ? (
          <ProfileEditor initialProfile={ownProfile} />
        ) : (
          <div className="auth-message" role="status">
            تعذر تحميل ملفك الشخصي حالياً. يمكنك إعادة تحميل الصفحة والمحاولة مجدداً.
          </div>
        )}
        <MemberBlocksManager initialBlocks={ownBlocks} />
        <div className="account-security-section">
          <div>
            <p className="eyebrow">أمان الحساب</p>
            <h2>البريد الإلكتروني</h2>
            <p className="current-email" dir="ltr">{currentEmail || "—"}</p>
          </div>
          <ChangeEmailForm currentEmail={currentEmail} />
          <p className="auth-footnote">
            تغيير البريد لا ينشئ حساباً جديداً ولا يغيّر رمز العضوية أو صلاحيات
            مرتبطة بمعرّف الحساب الثابت. يجب تأكيد العنوان الجديد، وقد يتطلب
            الإعداد تأكيد العنوان الحالي أيضاً.
          </p>
        </div>
        <div className="account-notice">
          <strong>قبل نشر الملف الزوجي</strong>
          <p>
            يجب إكمال التحقق من الهوية والأهلية العمرية، ثم مراجعة إعدادات
            الخصوصية. لا يتيح الحساب الحالي البحث أو المحادثات أو إرسال طلبات
            الزواج قبل تنفيذ هذه المراحل.
          </p>
        </div>
        <Link href="/" className="secondary-action account-home-link">
          العودة إلى الرئيسية
        </Link>
      </section>
    </main>
  );
}
