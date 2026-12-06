"use server";

import { redirect } from "next/navigation";

import { getSupabasePublicConfig } from "../../lib/supabase/config";
import { createClient } from "../../lib/supabase/server";

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export type ProfileUpdateInput = {
  display_name: string | null;
};


export async function updateProfileAction(input: ProfileUpdateInput): Promise<{
  ok: boolean;
  message: string;
  profile?: {
    display_name: string | null;
    profile_status: string;
    updated_at: string;
  };
}> {
  const config = getSupabasePublicConfig();
  if (!config) return { ok: false, message: "خدمة الحساب غير مهيأة حالياً." };

  const supabase = await createClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  if (claimsError || !claimsData?.claims) {
    return { ok: false, message: "انتهت جلسة الدخول. سجّل الدخول مجدداً." };
  }
  const { data: sessionData } = await supabase.auth.getSession();
  const accessToken = sessionData.session?.access_token;
  if (!accessToken) return { ok: false, message: "انتهت جلسة الدخول. سجّل الدخول مجدداً." };

  try {
    const response = await fetch(
      `${config.url.replace(/\/+$/, "")}/functions/v1/api-v1/me/profile`,
      {
        method: "PUT",
        cache: "no-store",
        headers: {
          apikey: config.publishableKey,
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(input),
      },
    );
    const body = await response.json() as {
      data?: { profile?: ProfileUpdateInput & { profile_status: string; updated_at: string } };
    };
    if (!response.ok || !body.data?.profile) {
      return {
        ok: false,
        message: response.status === 400
          ? "راجع الاسم المعروض قبل الحفظ."
          : "تعذر حفظ الملف حالياً. حاول مجدداً.",
      };
    }
    return {
      ok: true,
      message: "تم حفظ التعديلات في حسابك.",
      profile: body.data.profile,
    };
  } catch {
    return { ok: false, message: "تعذر الاتصال بالخادم. تحقق من الاتصال وحاول مجدداً." };
  }
}


export async function unblockMemberAction(targetMembershipCode: string): Promise<{
  ok: boolean;
  message: string;
}> {
  const memberCodePattern = /^MRG-(?:[0-9]{4}-[0-9]{4}|PRO-0000)$/i;
  const membershipCode = targetMembershipCode.trim().toUpperCase();
  if (!memberCodePattern.test(membershipCode)) {
    return { ok: false, message: "تعذر التحقق من العضو المحدد." };
  }
  const config = getSupabasePublicConfig();
  if (!config) return { ok: false, message: "خدمة الحساب غير مهيأة حالياً." };

  const supabase = await createClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  if (claimsError || !claimsData?.claims) {
    return { ok: false, message: "انتهت جلسة الدخول. سجّل الدخول مجدداً." };
  }
  const { data: sessionData } = await supabase.auth.getSession();
  const accessToken = sessionData.session?.access_token;
  if (!accessToken) return { ok: false, message: "انتهت جلسة الدخول. سجّل الدخول مجدداً." };

  try {
    const response = await fetch(
      `${config.url.replace(/\/+$/, "")}/functions/v1/api-v1/me/blocks/${encodeURIComponent(membershipCode)}`,
      {
        method: "DELETE",
        cache: "no-store",
        headers: {
          apikey: config.publishableKey,
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );
    if (!response.ok) {
      return {
        ok: false,
        message: response.status === 403
          ? "لا تملك صلاحية فك هذا الحظر."
          : "تعذر فك الحظر حالياً. حاول مجدداً.",
      };
    }
    return { ok: true, message: "تم فك الحظر." };
  } catch {
    return { ok: false, message: "تعذر الاتصال بالخادم. تحقق من الاتصال وحاول مجدداً." };
  }
}
