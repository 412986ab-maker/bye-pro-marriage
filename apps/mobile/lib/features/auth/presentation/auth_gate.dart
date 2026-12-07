import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../application/auth_state_provider.dart';
import 'account_screen.dart';
import 'auth_screen.dart';
import 'reset_password_screen.dart';
import '../../landing/presentation/landing_screen.dart';

class AuthGate extends ConsumerWidget {
  const AuthGate({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authState = ref.watch(authStateProvider);
    return authState.when(
      data: (state) {
        if (state.event == AuthChangeEvent.passwordRecovery &&
            state.session != null) {
          return const ResetPasswordScreen();
        }

        return state.session == null
            ? const LandingScreen()
            : const AccountScreen();
      },
      loading: () => const Scaffold(
        body: Center(child: CircularProgressIndicator()),
      ),
      error: (error, stackTrace) => const LandingScreen(),
    );
  }
}
