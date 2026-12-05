# Marriage Android

Arabic-first Flutter application foundation.

## Stack

- Flutter stable 3.50.1
- Dart 3.14
- Riverpod 3.5.0
- Material 3 with centrally managed color and typography tokens

## Prepare the Android runner

From this directory, generate the Android platform shell once:

```bash
flutter create --platforms=android --org com.byepro --project-name marriage_mobile .
flutter pub get
flutter run
```

The repository currently includes the shared Dart application source and tests. The generated Android platform folder is deliberately not committed yet; it is created by the documented command and by CI before the Android debug build.

## Current boundary

The current screen is a tested app foundation, not a live registration client. It does not authenticate users, access private profiles, or send marriage requests until the shared backend and its authorization contracts are implemented.
