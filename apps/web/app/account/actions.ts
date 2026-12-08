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
  country_code: string | null;
  city_name: string | null;
  visibility: "private" | "members" | "approved_connections";
};

export async function updateProfileAction(input: ProfileUpdateInput): Promise<{
  ok: boolean;
  message: string;
  profile?: {
    display_name: string | null;
    country_code: string | null;
    city_name: string | null;
    profile_status: string;
    visibility: string;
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
          ? "راجع الاسم ورمز الدولة والمدينة؛ تأكد من إدخال رمز دولة صحيح قبل المدينة."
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
