/// Shared client-side validation rules for the private profile editor.
///
/// The API remains authoritative; this helper only keeps the Android form
/// aligned with the server's display_name constraints.
String? validateDisplayName(String? value) {
  final normalized = value?.trim() ?? '';
  if (normalized.length > 100) {
    return 'الحد الأقصى 100 حرف.';
  }
  return null;
}

String? normalizeDisplayName(String? value) {
  final normalized = value?.trim() ?? '';
  return normalized.isEmpty ? null : normalized;
}
