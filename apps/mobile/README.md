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
python3 tool/patch_android_manifest.py android/app/src/main/AndroidManifest.xml com.byepro.marriage
flutter pub get
flutter analyze --fatal-infos
flutter test
python3 tool/run_flutter_android.py build apk --debug
```

## Run against local Supabase

Pass your local Supabase URL and publishable key at build time:

```bash
python3 tool/run_flutter_android.py run \
  --dart-define=SUPABASE_URL=http://10.0.2.2:54321 \
  --dart-define=SUPABASE_PUBLISHABLE_KEY=YOUR_LOCAL_PUBLISHABLE_KEY
```

For a physical device, use the reachable LAN address of the development computer instead of `10.0.2.2`.

## Current authentication boundary

- Email/password signup, sign-in, password recovery and email-change requests use Supabase Auth. Email changes first send a Supabase reauthentication OTP to the current email; the new address is submitted with that nonce and the Android redirect, then normal Auth email confirmations must be completed. The account UUID and membership code remain unchanged. Recovery returns through the Android deep link and requires a verified recovery session before setting a new password.
- Accounts requiring email confirmation must confirm the address before signing in. Android returns through `com.byepro.marriage://auth-callback/`; CI adds and validates the Android intent filter.
- The app reads account status and membership code only through the shared `api-v1` Edge Function.
- No service-role key is included in the app.
- Profile publication, identity/age verification, discovery, marriage requests and messaging are not yet available.

The local Edge Function must be served with an allowed browser origin configuration, and the local Supabase stack must be running. There is no hosted Supabase project linked yet.

## Android command wrapper

Use `tool/run_flutter_android.py` for Gradle-backed Flutter commands, including `run`, `build` and `install`. It applies the Flutter 3.50.1 Gradle plugin repository setup only while the command runs, then restores the SDK settings file.
