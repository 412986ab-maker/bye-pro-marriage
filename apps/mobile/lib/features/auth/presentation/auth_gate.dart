import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../application/auth_state_provider.dart';
import 'account_screen.dart';
import 'auth_screen.dart';

class AuthGate extends ConsumerWidget {
  const AuthGate({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final currentSession = Supabase.instance.client.auth.currentSession;
    if (currentSession != null) return const AccountScreen();

    final authState = ref.watch(authStateProvider);
    return authState.when(
      data: (state) => state.session == null
          ? const AuthScreen()
          : const AccountScreen(),
      loading: () => const Scaffold(
        body: Center(child: CircularProgressIndicator()),
      ),
      error: (error, stackTrace) => const AuthScreen(),
    );
  }
}
