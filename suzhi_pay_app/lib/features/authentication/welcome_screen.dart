import 'package:dio/dio.dart';
import 'package:flutter/material.dart';

import '../../core/api_client.dart';
import '../../core/firebase_service.dart';
import '../../core/secure_storage.dart';
import '../navigation/main_shell.dart';
import 'phone_entry_screen.dart';

class WelcomeScreen extends StatefulWidget {
  const WelcomeScreen({super.key});

  @override
  State<WelcomeScreen> createState() => _WelcomeScreenState();
}

class _WelcomeScreenState extends State<WelcomeScreen> {
  final GoogleSignInService _googleSignIn = GoogleSignInService();
  bool _isGoogleLoading = false;

  Future<void> _signInWithGoogle() async {
    if (_isGoogleLoading) return;
    setState(() => _isGoogleLoading = true);
    try {
      final idToken = await _googleSignIn.signInAndGetIdToken();
      if (idToken == null || idToken.isEmpty) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Google Sign-In cancelled')),
        );
        return;
      }

      final res = await ApiClient.dio.post(
        '/auth/firebase',
        options: Options(headers: {'Authorization': 'Bearer $idToken'}),
      );

      if (res.data['success'] == true) {
        final walletStatus =
            (res.data['walletStatus'] ?? res.data['user']?['wallet_status'] ?? 'active')
                .toString();
        if (walletStatus != 'active') {
          if (!mounted) return;
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text('Wallet provisioning is pending. Please retry shortly.'),
            ),
          );
          return;
        }
        await SecureStorage.saveTokens(
          res.data['accessToken'],
          res.data['refreshToken'],
        );
        final suzhiId = res.data['suzhiId'] ?? res.data['user']?['suzhi_id'];
        if (suzhiId != null) {
          await SecureStorage.saveSuzhiId(suzhiId.toString());
        }
        if (!mounted) return;
        Navigator.pushAndRemoveUntil(
          context,
          MaterialPageRoute(builder: (_) => const MainShell()),
          (route) => false,
        );
      }
    } on DioException catch (e) {
      if (!mounted) return;
      final msg = e.response?.statusCode == 403
          ? 'Please verify your mobile number first to create a Suzhi account.'
          : 'Google Sign-In failed. Please try again.';
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Google Sign-In failed. Please try again.')),
      );
    } finally {
      if (mounted) setState(() => _isGoogleLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      child: Scaffold(
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.account_balance_wallet,
                size: 100, color: Color(0xFF1E3A8A)),
            const SizedBox(height: 24),
            Text('Welcome to Suzhi Pay',
                style: Theme.of(context).textTheme.headlineMedium),
            const SizedBox(height: 48),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF1E3A8A),
                foregroundColor: Colors.white,
                minimumSize: const Size(220, 50),
              ),
              onPressed: () {
                Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => const PhoneEntryScreen()),
                );
              },
              child: const Text('Get Started'),
            ),
            const SizedBox(height: 16),
            OutlinedButton.icon(
              style: OutlinedButton.styleFrom(
                minimumSize: const Size(220, 50),
              ),
              onPressed: _isGoogleLoading ? null : _signInWithGoogle,
              icon: const Icon(Icons.login_rounded),
              label: Text(
                  _isGoogleLoading ? 'Signing in...' : 'Continue with Google'),
            ),
          ],
        ),
      ),
    ),
    );
  }
}
