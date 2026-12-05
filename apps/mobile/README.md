# Marriage Android

Arabic-first Flutter application with Supabase Auth and the shared member API.

## Stack

- Flutter stable 3.50.1
- Dart 3.14
- Riverpod 3.5.0
- Supabase Flutter 2.18.3
- Material 3 through `material_ui` 1.12.0
- Centralized color and typography tokens

## Prepare the Android runner

Generate the Android platform shell once:

```bash
flutter create --platforms=android --org com.byepro --project-name marriage_mobile .
flutter pub get
```

## Run against local Supabase

Pass your local Supabase URL and publishable key at build time:

```bash
flutter run \
  --dart-define=SUPABASE_URL=http://10.0.2.2:54321 \
  --dart-define=SUPABASE_PUBLISHABLE_KEY=YOUR_LOCAL_PUBLISHABLE_KEY
```

For a physical device, use the reachable LAN address of the development computer instead of `10.0.2.2`.

## Current authentication boundary

- Email/password signup and sign-in use Supabase Auth.
- Accounts requiring email confirmation must confirm the address before signing in. Android returns through `com.byepro.marriage://auth-callback/`; CI adds and validates the Android intent filter.
- The app reads account status and membership code only through the shared `api-v1` Edge Function.
- No service-role key is included in the app.
- Profile publication, identity/age verification, discovery, marriage requests and messaging are not yet available.

The local Edge Function must be served with an allowed browser origin configuration, and the local Supabase stack must be running. There is no hosted Supabase project linked yet.
