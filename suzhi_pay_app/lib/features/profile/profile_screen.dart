import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/api_client.dart';
import '../../core/secure_storage.dart';
import '../authentication/welcome_screen.dart';
import '../home/providers/home_providers.dart';
import '../../models/user_settings.dart';

final settingsProvider = FutureProvider<UserSettings>((ref) async {
  final id = ref.watch(suzhiIdProvider);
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

  @override
  Widget build(BuildContext context) {
    final settingsAsync = ref.watch(settingsProvider);
    final profileAsync = ref.watch(profileProvider); // Inherited from Home phase
    final suzhiId = ref.watch(suzhiIdProvider);
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(title: const Text('Profile & Settings')),
      body: settingsAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(child: Text('Error: $e')),
        data: (settings) => ListView(
          children: [
            // Profile Header
            Container(
              padding: const EdgeInsets.all(24),
              color: theme.colorScheme.surface,
              child: profileAsync.when(
                data: (p) => Column(
                  children: [
                    CircleAvatar(radius: 50, backgroundImage: NetworkImage(p.photoUrl)),
                    const SizedBox(height: 16),
                    Text(p.name, style: theme.textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.bold)),
                    const SizedBox(height: 4),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text(p.suzhiId, style: TextStyle(color: Colors.grey.shade600)),
                        if (settings.isVerified) const Padding(padding: EdgeInsets.only(left: 8), child: Icon(Icons.verified, color: Color(0xFF10B981), size: 18))
                      ],
                    ),
                    const SizedBox(height: 16),
                    OutlinedButton(onPressed: () {}, child: const Text('Edit Profile'))
                  ],
                ),
                loading: () => const CircularProgressIndicator(),
                error: (e, _) => const SizedBox(),
              ),
            ),
            const Divider(),
            
            // Security
            const Padding(padding: EdgeInsets.only(left: 16, top: 16, bottom: 8), child: Text('SECURITY', style: TextStyle(color: Colors.grey, fontWeight: FontWeight.bold, fontSize: 12))),
            SwitchListTile(
              title: const Text('Enable Biometrics'),
              subtitle: const Text('FaceID / TouchID'),
              value: settings.security['biometricsEnabled'] ?? false,
              onChanged: (v) => _toggleBiometrics(v, suzhiId),
              activeColor: const Color(0xFF1E3A8A),
            ),
            ListTile(title: const Text('Change App PIN'), trailing: const Icon(Icons.chevron_right), onTap: () {}),
            ListTile(title: const Text('Active Sessions'), subtitle: Text('${settings.security['activeSessions']} device(s)'), trailing: const Icon(Icons.chevron_right), onTap: () {}),
            
            // Preferences
            const Padding(padding: EdgeInsets.only(left: 16, top: 16, bottom: 8), child: Text('PREFERENCES', style: TextStyle(color: Colors.grey, fontWeight: FontWeight.bold, fontSize: 12))),
            SwitchListTile(
              title: const Text('Hide Balance by Default'),
              value: settings.preferences['hideBalance'] ?? false,
              onChanged: (v) => _toggleHideBalance(v, suzhiId),
              activeColor: const Color(0xFF1E3A8A),
            ),
            ListTile(title: const Text('Theme'), subtitle: Text(settings.preferences['theme'].toString().toUpperCase()), trailing: const Icon(Icons.chevron_right), onTap: () {}),
            
            // About
            const Padding(padding: EdgeInsets.only(left: 16, top: 16, bottom: 8), child: Text('ABOUT', style: TextStyle(color: Colors.grey, fontWeight: FontWeight.bold, fontSize: 12))),
            ListTile(title: const Text('Privacy Policy'), trailing: const Icon(Icons.open_in_new), onTap: () {}),
            ListTile(title: const Text('Terms of Service'), trailing: const Icon(Icons.open_in_new), onTap: () {}),
            ListTile(title: const Text('Help & Support'), trailing: const Icon(Icons.chevron_right), onTap: () {}),
            
            const SizedBox(height: 32),
            // Logout
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 24),
              child: ElevatedButton.icon(
                style: ElevatedButton.styleFrom(backgroundColor: Colors.red.shade50, foregroundColor: Colors.red, minimumSize: const Size(double.infinity, 50)),
                icon: const Icon(Icons.logout),
                label: const Text('Secure Logout'),
                onPressed: _logout,
              ),
            ),
            const SizedBox(height: 24),
            const Center(child: Text('Suzhi Pay v1.0.0', style: TextStyle(color: Colors.grey, fontSize: 12))),
            const SizedBox(height: 48),
          ],
        ),
      ),
    );
  }
}\n