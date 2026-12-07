import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/network/account_api.dart';
import '../../../core/network/current_account.dart';
import '../../../core/theme/app_colors.dart';
import '../application/profile_input_policy.dart';

const _profileStatusLabels = <String, String>{
  'draft': 'مسودة خاصة',
  'pending_review': 'قيد المراجعة',
  'published': 'منشور — مع بقاء شروط الظهور واجبة',
  'hidden': 'مخفي عن الاكتشاف',
  'suspended': 'موقوف عن الظهور',
};

class ProfileEditor extends StatefulWidget {
  const ProfileEditor({super.key});

  @override
  State<ProfileEditor> createState() => _ProfileEditorState();
}

class _ProfileEditorState extends State<ProfileEditor> {
  late Future<CurrentProfile> _profileFuture;

  @override
  void initState() {
    super.initState();
    _profileFuture = const AccountApi().getCurrentProfile();
  }

  void _reload() {
    setState(() {
      _profileFuture = const AccountApi().getCurrentProfile();
    });
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<CurrentProfile>(
      future: _profileFuture,
      builder: (context, snapshot) {
        if (snapshot.connectionState != ConnectionState.done) {
          return const Padding(
            padding: EdgeInsets.symmetric(vertical: 24),
            child: Center(child: CircularProgressIndicator()),
          );
        }
        if (snapshot.hasError || !snapshot.hasData) {
          return _ProfilePanel(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text('تعذر تحميل الملف الشخصي حالياً.'),
                const SizedBox(height: 10),
                OutlinedButton(onPressed: _reload, child: const Text('إعادة المحاولة')),
              ],
            ),
          );
        }
        return _ProfileEditorForm(
          key: ValueKey(snapshot.data!.updatedAt.toIso8601String()),
          initialProfile: snapshot.data!,
        );
      },
    );
  }
}

class _ProfileEditorForm extends StatefulWidget {
  const _ProfileEditorForm({super.key, required this.initialProfile});
  final CurrentProfile initialProfile;

  @override
  State<_ProfileEditorForm> createState() => _ProfileEditorFormState();
}

class _ProfileEditorFormState extends State<_ProfileEditorForm> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _nameController;
  bool _saving = false;
  String? _message;

  @override
  void initState() {
    super.initState();
    _nameController = TextEditingController(text: widget.initialProfile.displayName ?? '');
  }

  @override
  void dispose() {
    _nameController.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (_saving || !_formKey.currentState!.validate()) return;
    setState(() {
      _saving = true;
      _message = null;
    });
    try {
      final updated = await const AccountApi().updateCurrentProfile(
        displayName: normalizeDisplayName(_nameController.text),
      );
      if (!mounted) return;
      setState(() {
        _nameController.text = updated.displayName ?? '';
        _message = 'تم حفظ الاسم في ملفك الخاص.';
      });
    } on AccountApiException catch (error) {
      if (!mounted) return;
      setState(() => _message = error.message);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return _ProfilePanel(
      child: Form(
        key: _formKey,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                Expanded(child: Text('معلوماتك الأساسية', style: Theme.of(context).textTheme.titleMedium)),
                _ProfileStatusLabel(
                  value: _profileStatusLabels[widget.initialProfile.profileStatus] ??
                      'حالة غير معروفة — خاص',
                ),
              ],
            ),
            const SizedBox(height: 8),
            const Text(
              'الاسم المعروض خاص بك حالياً ولا يثبت الهوية أو ينشر الملف. جمهور كل حقل سيُدار بصورة مستقلة.',
              style: TextStyle(color: AppColors.muted, fontSize: 11, height: 1.8),
            ),
            const SizedBox(height: 10),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: AppColors.surfaceSoft,
                borderRadius: BorderRadius.circular(13),
                border: Border.all(color: AppColors.border),
              ),
              child: const Text(
                'حالة الملف يحددها الخادم. حتى حالة «منشور» لا تعني الظهور تلقائياً؛ '
                'تظل أهلية العمر والهوية وسياسة الدولة والمراجعة وموافقتك على الظهور شروطاً مستقلة. '
                'إذا كانت الحالة غير معروفة، يبقى الملف خاصاً.',
                style: TextStyle(color: AppColors.muted, fontSize: 11, height: 1.8),
              ),
            ),
            const SizedBox(height: 16),
            const _FieldLabel('الاسم المعروض'),
            TextFormField(
              controller: _nameController,
              maxLength: 100,
              maxLengthEnforcement: MaxLengthEnforcement.enforced,
              textInputAction: TextInputAction.done,
              decoration: const InputDecoration(hintText: 'كيف تحب أن يظهر اسمك؟', counterText: ''),
              validator: validateDisplayName,
            ),
            const SizedBox(height: 16),
            FilledButton(
              onPressed: _saving ? null : _save,
              child: Text(_saving ? 'جارٍ الحفظ...' : 'حفظ الاسم'),
            ),
            if (_message != null) ...[
              const SizedBox(height: 10),
              Text(_message!, textAlign: TextAlign.center, style: const TextStyle(fontSize: 12, color: AppColors.muted)),
            ],
          ],
        ),
      ),
    );
  }
}

class _ProfilePanel extends StatelessWidget {
  const _ProfilePanel({required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppColors.border),
      ),
      child: child,
    );
  }
}

class _ProfileStatusLabel extends StatelessWidget {
  const _ProfileStatusLabel({required this.value});

  final String value;

  @override
  Widget build(BuildContext context) {
    return Flexible(
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(30),
          border: Border.all(color: AppColors.border),
        ),
        child: Text(
          value,
          textAlign: TextAlign.center,
          style: const TextStyle(fontSize: 10, color: AppColors.muted, fontWeight: FontWeight.w700),
        ),
      ),
    );
  }
}

class _FieldLabel extends StatelessWidget {
  const _FieldLabel(this.value);
  final String value;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 7),
      child: Text(value, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
    );
  }
}
