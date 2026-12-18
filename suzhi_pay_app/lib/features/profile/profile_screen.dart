import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../config/theme_provider.dart';
import '../../core/api_client.dart';
import '../../core/secure_storage.dart';
import '../../models/user_settings.dart';
import '../authentication/welcome_screen.dart';
import '../home/providers/home_providers.dart';
import 'edit_profile_screen.dart';
import 'notification_settings_screen.dart';
import 'security_settings_screen.dart';
import 'wallet_backup_screen.dart';
import 'wallet_info_screen.dart';

final settingsProvider = FutureProvider<UserSettings>((ref) async {
  final id = await ref.watch(suzhiIdProvider.future);
  if (id == null || id.isEmpty) {
    throw Exception('Session expired');
  }
  final res = await ApiClient.dio.get('/user/settings/$id');
  return UserSettings.fromJson(res.data['settings']);
});

class ProfileScreen extends ConsumerStatefulWidget {
  const ProfileScreen({super.key});
  @override
  ConsumerState<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends ConsumerState<ProfileScreen> {
  
  Future<void> _logout() async {
    try {
      await ApiClient.dio.post('/auth/logout');
    } catch (_) {} // Ignore network errors on logout
    
    await SecureStorage.clearAll();
    ref.invalidate(suzhiIdProvider);
    ref.invalidate(profileProvider);
    ref.invalidate(balanceProvider);
    ref.invalidate(historyProvider);
    
    if (!mounted) return;
    Navigator.pushAndRemoveUntil(
      context,
      MaterialPageRoute(builder: (_) => const WelcomeScreen()),
      (route) => false, // Clears the entire navigation stack
    );
  }

  Future<void> _toggleBiometrics(bool val, String suzhiId) async {
    // Mock local_auth biometric prompt here
    await ApiClient.dio.put('/user/security/$suzhiId', data: {'security': {'biometricsEnabled': val}});
    ref.invalidate(settingsProvider);
  }

  Future<void> _toggleHideBalance(bool val, String suzhiId) async {
    await ApiClient.dio.put('/user/preferences/$suzhiId', data: {'preferences': {'hideBalance': val}});
    ref.invalidate(settingsProvider);
  }

  String _themeModeLabel(ThemeMode mode) {
    switch (mode) {
      case ThemeMode.system:
        return 'System Default';
      case ThemeMode.light:
        return 'Light Mode';
      case ThemeMode.dark:
        return 'Dark Mode';
    }
  }

  Future<void> _showThemeModeDialog(ThemeMode currentMode) async {
    final selected = await showDialog<ThemeMode>(
      context: context,
      builder: (ctx) => SimpleDialog(
        title: const Text('Theme Mode'),
        children: [
          RadioListTile<ThemeMode>(
            title: const Text('System Default'),
            value: ThemeMode.system,
            groupValue: currentMode,
            onChanged: (v) => Navigator.pop(ctx, v),
          ),
          RadioListTile<ThemeMode>(
            title: const Text('Light Mode'),
            value: ThemeMode.light,
            groupValue: currentMode,
            onChanged: (v) => Navigator.pop(ctx, v),
          ),
          RadioListTile<ThemeMode>(
            title: const Text('Dark Mode'),
            value: ThemeMode.dark,
            groupValue: currentMode,
            onChanged: (v) => Navigator.pop(ctx, v),
          ),
        ],
      ),
    );
    if (selected != null) {
      await ref.read(themeModeProvider.notifier).setThemeMode(selected);
    }
  }

  @override
  Widget build(BuildContext context) {
    final settingsAsync = ref.watch(settingsProvider);
    final profileAsync = ref.watch(profileProvider); // Inherited from Home phase
    final suzhiId = ref.watch(suzhiIdProvider);
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(title: const Text('Profile & Settings')),
      body: ListView(
        children: [
          // Profile Header
          Container(
            padding: const EdgeInsets.all(24),
            color: theme.colorScheme.surface,
            child: profileAsync.when(
              data: (p) => Column(
                children: [
                  CircleAvatar(
                    radius: 50,
                    backgroundImage: p.photoUrl.isNotEmpty ? NetworkImage(p.photoUrl) : null,
                    child: p.photoUrl.isEmpty ? const Icon(Icons.person, size: 48) : null,
                  ),
                  const SizedBox(height: 16),
                  Text(p.name, style: theme.textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.bold)),
                  const SizedBox(height: 4),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(p.suzhiId, style: TextStyle(color: theme.colorScheme.onSurfaceVariant)),
                      if (settingsAsync.valueOrNull?.isVerified == true)
                        const Padding(
                          padding: EdgeInsets.only(left: 8),
                          child: Icon(Icons.verified, color: Color(0xFF10B981), size: 18),
                        ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  OutlinedButton(
                    onPressed: () {
                      Navigator.push(
                        context,
                        MaterialPageRoute(
                          builder: (_) => const EditProfileScreen(),
                        ),
                      );
                    },
                    child: const Text('Edit Profile'),
                  ),
                ],
              ),
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (_, __) => Column(
                children: [
                  Icon(Icons.account_circle_outlined, size: 56, color: theme.colorScheme.onSurfaceVariant),
                  const SizedBox(height: 12),
                  const Text('Profile unavailable', style: TextStyle(fontWeight: FontWeight.w600)),
                  const SizedBox(height: 4),
                  Text(
                    'Could not load your profile details right now.',
                    style: TextStyle(color: theme.colorScheme.onSurfaceVariant, fontSize: 13),
                  ),
                  const SizedBox(height: 12),
                  OutlinedButton.icon(
                    onPressed: () {
                      ref.invalidate(profileProvider);
                      ref.invalidate(settingsProvider);
                    },
                    icon: const Icon(Icons.refresh, size: 18),
                    label: const Text('Retry'),
                  ),
                ],
              ),
            ),
          ),
          const Divider(),

          // Account Settings (Security & Preferences from backend)
          settingsAsync.when(
            loading: () => const Padding(
              padding: EdgeInsets.all(24),
              child: Center(child: CircularProgressIndicator()),
            ),
            error: (_, __) => Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              child: Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: theme.colorScheme.surface,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: theme.colorScheme.outline),
                ),
                child: Row(
                  children: [
                    Icon(Icons.cloud_off_outlined, color: theme.colorScheme.onSurfaceVariant),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        'Unable to load account settings. You can still manage app preferences below.',
                        style: TextStyle(color: theme.colorScheme.onSurfaceVariant, fontSize: 13),
                      ),
                    ),
                    TextButton(
                      onPressed: () => ref.invalidate(settingsProvider),
                      child: const Text('Retry'),
                    ),
                  ],
                ),
              ),
            ),
            data: (settings) => Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Padding(
                  padding: EdgeInsets.only(left: 16, top: 16, bottom: 8),
                  child: Text('SECURITY', style: TextStyle(color: Colors.grey, fontWeight: FontWeight.bold, fontSize: 12)),
                ),
                SwitchListTile(
                  title: const Text('Enable Biometrics'),
                  subtitle: const Text('FaceID / TouchID'),
                  value: settings.security['biometricsEnabled'] ?? false,
                  onChanged: (v) => _toggleBiometrics(v, suzhiId.valueOrNull ?? ''),
                  activeColor: theme.colorScheme.primary,
                ),
                ListTile(title: const Text('Change App PIN'), trailing: const Icon(Icons.chevron_right), onTap: () {}),
                ListTile(
                  title: const Text('Active Sessions'),
                  subtitle: Text('${settings.security['activeSessions']} device(s)'),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () {},
                ),
                const Padding(
                  padding: EdgeInsets.only(left: 16, top: 16, bottom: 8),
                  child: Text('PREFERENCES', style: TextStyle(color: Colors.grey, fontWeight: FontWeight.bold, fontSize: 12)),
                ),
                SwitchListTile(
                  title: const Text('Hide Balance by Default'),
                  value: settings.preferences['hideBalance'] ?? false,
                  onChanged: (v) => _toggleHideBalance(v, suzhiId.valueOrNull ?? ''),
                  activeColor: theme.colorScheme.primary,
                ),
              ],
            ),
          ),

          // App Preferences & Account Modules (always available)
          ListTile(
            leading: const Icon(Icons.account_balance_wallet_outlined),
            title: const Text('Wallet Information'),
            trailing: const Icon(Icons.chevron_right),
            onTap: () => Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => const WalletInfoScreen()),
            ),
          ),
          ListTile(
            leading: const Icon(Icons.security_outlined),
            title: const Text('Security Settings'),
            trailing: const Icon(Icons.chevron_right),
            onTap: () => Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => const SecuritySettingsScreen()),
            ),
          ),
          ListTile(
            leading: const Icon(Icons.notifications_outlined),
            title: const Text('Notification Preferences'),
            trailing: const Icon(Icons.chevron_right),
            onTap: () => Navigator.push(
              context,
              MaterialPageRoute(
                  builder: (_) => const NotificationSettingsScreen()),
            ),
          ),
          ListTile(
            leading: const Icon(Icons.backup_outlined),
            title: const Text('Wallet Backup & Recovery'),
            trailing: const Icon(Icons.chevron_right),
            onTap: () => Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => const WalletBackupScreen()),
            ),
          ),
          ListTile(
            leading: const Icon(Icons.palette_outlined),
            title: const Text('Theme Mode'),
            subtitle: Text(_themeModeLabel(ref.watch(themeModeProvider))),
            trailing: const Icon(Icons.chevron_right),
            onTap: () => _showThemeModeDialog(ref.read(themeModeProvider)),
          ),

          // About
          const Padding(padding: EdgeInsets.only(left: 16, top: 16, bottom: 8), child: Text('ABOUT', style: TextStyle(color: Colors.grey, fontWeight: FontWeight.bold, fontSize: 12))),
          ListTile(title: const Text('Privacy Policy'), trailing: const Icon(Icons.open_in_new), onTap: () {}),
          ListTile(title: const Text('Terms of Service'), trailing: const Icon(Icons.open_in_new), onTap: () {}),
          ListTile(title: const Text('Help & Support'), trailing: const Icon(Icons.chevron_right), onTap: () {}),

          const SizedBox(height: 32),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: ElevatedButton.icon(
              onPressed: _logout,
              icon: const Icon(Icons.logout),
              label: const Text('Logout'),
              style: ElevatedButton.styleFrom(
                backgroundColor: theme.colorScheme.error,
                foregroundColor: theme.colorScheme.onError,
              ),
            ),
          ),
          const SizedBox(height: 24),
        ],
      ),
    );
  }
}
