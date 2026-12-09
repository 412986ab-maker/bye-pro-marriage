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
  String? _savedDisplayName;
  bool _saving = false;
  String? _message;
  bool _saveSucceeded = false;

  bool get _hasChanges =>
      normalizeDisplayName(_nameController.text) != _savedDisplayName;

  @override
  void initState() {
    super.initState();
    _savedDisplayName = widget.initialProfile.displayName;
    _nameController = TextEditingController(text: widget.initialProfile.displayName ?? '');
  }

  @override
  void dispose() {
    _nameController.dispose();
    super.dispose();
  }

  void _discardChanges() {
    setState(() {
      _nameController.text = _savedDisplayName ?? '';
      _message = null;
      _saveSucceeded = false;
    });
  }

  Future<void> _save() async {
    if (_saving || !_hasChanges || !_formKey.currentState!.validate()) return;
    setState(() {
      _saving = true;
      _message = null;
      _saveSucceeded = false;
    });
    try {
      final updated = await const AccountApi().updateCurrentProfile(
        displayName: normalizeDisplayName(_nameController.text),
      );
      if (!mounted) return;
      setState(() {
        _savedDisplayName = updated.displayName;
        _nameController.text = updated.displayName ?? '';
        _message = 'تم حفظ الاسم في ملفك الخاص.';
        _saveSucceeded = true;
      });
    } on AccountApiException catch (error) {
      if (!mounted) return;
      setState(() {
        _message = error.message;
        _saveSucceeded = false;
      });
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final displayName = _nameController.text.trim();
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
              'يمكنك تعديل الاسم المعروض فقط في الوقت الحالي. لا يثبت الاسم الهوية '
              'ولا يؤدي حفظه إلى نشر الملف أو إظهاره للأعضاء.',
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
            const SizedBox(height: 15),
            ProfileNamePreview(displayName: displayName),
            const SizedBox(height: 16),
            const _FieldLabel('الاسم المعروض'),
            TextFormField(
              controller: _nameController,
              maxLength: 100,
              maxLengthEnforcement: MaxLengthEnforcement.enforced,
              textInputAction: TextInputAction.done,
              decoration: const InputDecoration(hintText: 'كيف تحب أن يظهر اسمك؟', counterText: ''),
              onChanged: (_) {
                setState(() {
                  _message = null;
                  _saveSucceeded = false;
                });
              },
              validator: validateDisplayName,
            ),
            const SizedBox(height: 3),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'اختياري، وبحد أقصى 100 حرف.',
                  style: TextStyle(color: AppColors.muted, fontSize: 10),
                ),
                Text(
                  '${_nameController.text.length}/100',
                  textDirection: TextDirection.ltr,
                  style: const TextStyle(color: AppColors.muted, fontSize: 10),
                ),
              ],
            ),
            const SizedBox(height: 16),
            FilledButton(
              onPressed: _saving || !_hasChanges ? null : _save,
              child: Text(_saving ? 'جارٍ الحفظ...' : 'حفظ الاسم'),
            ),
            const SizedBox(height: 8),
            OutlinedButton(
              onPressed: _saving || !_hasChanges ? null : _discardChanges,
              child: const Text('إلغاء التعديلات'),
            ),
            if (_message != null) ...[
              const SizedBox(height: 10),
              Text(
                _message!,
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 12,
                  color: _saveSucceeded ? const Color(0xFF28764D) : AppColors.muted,
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}


class ProfileNamePreview extends StatelessWidget {
  const ProfileNamePreview({super.key, required this.displayName});

  final String displayName;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(17),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: AppColors.accent.withValues(alpha: 0.65)),
        gradient: const LinearGradient(
          begin: AlignmentDirectional.topStart,
          end: AlignmentDirectional.bottomEnd,
          colors: [AppColors.surface, AppColors.surfaceSoft],
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'معاينة خاصة داخل حسابك',
                style: TextStyle(
                  color: Color(0xFF9A7132),
                  fontSize: 10,
                  fontWeight: FontWeight.w800,
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
                decoration: BoxDecoration(
                  color: AppColors.surface,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: AppColors.border),
                ),
                child: const Text(
                  'خاصة',
                  style: TextStyle(
                    color: AppColors.brandDeep,
                    fontSize: 10,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Text(
            displayName.isEmpty ? 'اسمك المعروض سيظهر هنا' : displayName,
            style: Theme.of(context).textTheme.titleLarge?.copyWith(
                  color: AppColors.brandDeep,
                  fontWeight: FontWeight.w900,
                ),
          ),
          const SizedBox(height: 6),
          const Text(
            'هذه معاينة لك وحدك، ولا تنشئ صفحة عامة أو إذناً بمشاركة بياناتك.',
            style: TextStyle(
              color: AppColors.muted,
              fontSize: 10,
              height: 1.8,
            ),
          ),
        ],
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
