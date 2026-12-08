import 'package:material_ui/material_ui.dart';

import '../../../core/network/account_api.dart';
import '../../../core/network/current_account.dart';
import '../../../core/theme/app_colors.dart';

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
  const _ProfileEditorForm({
    super.key,
    required this.initialProfile,
  });

  final CurrentProfile initialProfile;

  @override
  State<_ProfileEditorForm> createState() => _ProfileEditorFormState();
}

class _ProfileEditorFormState extends State<_ProfileEditorForm> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _nameController;
  late final TextEditingController _countryController;
  late final TextEditingController _cityController;
  late String _visibility;
  bool _saving = false;
  String? _message;

  @override
  void initState() {
    super.initState();
    _nameController = TextEditingController(text: widget.initialProfile.displayName ?? '');
    _countryController = TextEditingController(text: widget.initialProfile.countryCode ?? '');
    _cityController = TextEditingController(text: widget.initialProfile.cityName ?? '');
    _visibility = widget.initialProfile.visibility;
  }

  @override
  void dispose() {
    _nameController.dispose();
    _countryController.dispose();
    _cityController.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (_saving || !_formKey.currentState!.validate()) return;
    setState(() {
      _saving = true;
      _message = null;
    });
    try {
      final updatedProfile = await const AccountApi().updateCurrentProfile(
        displayName: _nameController.text.trim().isEmpty ? null : _nameController.text.trim(),
        countryCode: _countryController.text.trim().isEmpty ? null : _countryController.text.trim().toUpperCase(),
        cityName: _cityController.text.trim().isEmpty ? null : _cityController.text.trim(),
        visibility: _visibility,
      );
      if (!mounted) return;
      setState(() {
        _nameController.text = updatedProfile.displayName ?? '';
        _countryController.text = updatedProfile.countryCode ?? '';
        _cityController.text = updatedProfile.cityName ?? '';
        _visibility = updatedProfile.visibility;
        _message = 'تم حفظ التعديلات في حسابك.';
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
                Expanded(
                  child: Text('معلوماتك الأساسية', style: Theme.of(context).textTheme.titleMedium),
                ),
                const _DraftLabel(),
              ],
            ),
            const SizedBox(height: 8),
            const Text(
              'ملفك ما زال مسودة خاصة. اختيار جمهور الظهور لا ينشره ولا يتجاوز التحقق والمراجعة.',
              style: TextStyle(color: AppColors.muted, fontSize: 11, height: 1.8),
            ),
            const SizedBox(height: 16),
            const _FieldLabel('الاسم المعروض'),
            TextFormField(
              controller: _nameController,
              maxLength: 100,
              decoration: const InputDecoration(hintText: 'كيف تحب أن يظهر اسمك؟', counterText: ''),
              validator: (value) => (value?.trim().length ?? 0) > 100 ? 'الحد الأقصى 100 حرف.' : null,
            ),
            const SizedBox(height: 12),
            const _FieldLabel('رمز الدولة (ISO)'),
            TextFormField(
              controller: _countryController,
              textDirection: TextDirection.ltr,
              textAlign: TextAlign.left,
              maxLength: 2,
              textCapitalization: TextCapitalization.characters,
              decoration: const InputDecoration(hintText: 'LY', counterText: ''),
              validator: (value) {
                final code = value?.trim() ?? '';
                if (code.isNotEmpty && !RegExp(r'^[A-Za-z]{2}$').hasMatch(code)) {
                  return 'أدخل رمز دولة من حرفين مثل LY.';
                }
                if ((_cityController.text.trim().isNotEmpty) && code.isEmpty) {
                  return 'اختر رمز الدولة قبل إدخال المدينة.';
                }
                return null;
              },
            ),
            const SizedBox(height: 12),
            const _FieldLabel('المدينة'),
            TextFormField(
              controller: _cityController,
              maxLength: 100,
              decoration: const InputDecoration(hintText: 'اسم المدينة', counterText: ''),
              validator: (value) {
                if ((value?.trim().isNotEmpty ?? false) && _countryController.text.trim().isEmpty) {
                  return 'أدخل رمز الدولة أولاً.';
                }
                if ((value?.trim().length ?? 0) > 100) return 'الحد الأقصى 100 حرف.';
                return null;
              },
            ),
            const SizedBox(height: 12),
            const _FieldLabel('جمهور الظهور المفضّل'),
            DropdownButtonFormField<String>(
              initialValue: _visibility,
              decoration: const InputDecoration(border: OutlineInputBorder()),
              items: const [
                DropdownMenuItem(value: 'private', child: Text('خاص — أنا فقط')),
                DropdownMenuItem(value: 'members', child: Text('الأعضاء المؤهلون')),
                DropdownMenuItem(value: 'approved_connections', child: Text('الأشخاص الذين أوافق عليهم')),
              ],
              onChanged: _saving ? null : (value) {
                if (value != null) setState(() => _visibility = value);
              },
            ),
            const SizedBox(height: 16),
            FilledButton(
              onPressed: _saving ? null : _save,
              child: Text(_saving ? 'جارٍ الحفظ...' : 'حفظ التعديلات'),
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

class _DraftLabel extends StatelessWidget {
  const _DraftLabel();

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(30),
        border: Border.all(color: AppColors.border),
      ),
      child: const Text('مسودة خاصة', style: TextStyle(fontSize: 10, color: AppColors.muted)),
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
