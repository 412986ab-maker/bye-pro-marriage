abstract final class AppConfig {
  static const supabaseUrl = String.fromEnvironment("SUPABASE_URL");
  static const supabasePublishableKey =
      String.fromEnvironment("SUPABASE_PUBLISHABLE_KEY");
  static const authRedirectUrl = String.fromEnvironment(
    "AUTH_REDIRECT_URL",
    defaultValue: "com.byepro.marriage://auth-callback/",
  );

  static bool get isSupabaseConfigured =>
      supabaseUrl.isNotEmpty && supabasePublishableKey.isNotEmpty;
}
