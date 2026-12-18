import 'package:dio/dio.dart';
import 'package:flutter/material.dart';

import '../../core/api_client.dart';
import '../../core/firebase_service.dart';
import '../../core/secure_storage.dart';
import '../navigation/main_shell.dart';

bool isValidDevCredentials(String phone, String otp) {
  final normalizedPhone = phone.trim().replaceFirst(RegExp(r'^\+91'), '');
  return normalizedPhone == '9876543210' && otp.trim() == '123456';
}

String mapBackendAuthError(DioException e) {
  final status = e.response?.statusCode;
  if (status == 401) {
    return 'Authentication verification failed. Please try again or contact support.';
  }
  if (status == 404) {
    return 'No existing Suzhi account is linked to this verified phone number.';
  }
  if (status == 409) {
    return 'Account identity conflict. Please contact support.';
  }
  if (e.type == DioExceptionType.connectionError ||
      e.type == DioExceptionType.connectionTimeout ||
      e.type == DioExceptionType.receiveTimeout) {
    return 'Unable to connect to Suzhi Pay server.';
  }
  return 'Unable to verify account. Please try again.';
}

class OtpVerificationScreen extends StatefulWidget {
  final String phone;
  final String? verificationId;
  final int? resendToken;

  const OtpVerificationScreen({
    super.key,
    required this.phone,
    this.verificationId,
    this.resendToken,
  });

  @override
  State<OtpVerificationScreen> createState() => _OtpVerificationScreenState();
}

class _OtpVerificationScreenState extends State<OtpVerificationScreen> {
  final TextEditingController _otpController = TextEditingController();
  final FirebasePhoneAuthService _phoneAuth = FirebasePhoneAuthService();
  bool _isLoading = false;
  late String? _verificationId = widget.verificationId;
  late int? _resendToken = widget.resendToken;

  @override
  void dispose() {
    _otpController.dispose();
    super.dispose();
  }

  Future<void> _verifyOtp() async {
    if (_isLoading) return;
    final otp = _otpController.text.trim();
    if (otp.length != 6) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Enter the 6-digit OTP')),
      );
      return;
    }
    if (_verificationId == null || _verificationId!.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('OTP session missing. Please resend OTP.')),
      );
      return;
    }

    setState(() => _isLoading = true);
    try {
      final idToken = await _phoneAuth.verifyOtp(
        verificationId: _verificationId!,
        smsCode: otp,
      );
      if (idToken == null || idToken.isEmpty) {
        throw Exception('Missing Firebase ID token');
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
      } else {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Verification failed. Please try again.')),
        );
      }
    } on DioException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(mapBackendAuthError(e))),
      );
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Unable to verify OTP. Please check and try again.'),
        ),
      );
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _resendOtp() async {
    if (_isLoading) return;
    await _phoneAuth.sendOtp(
      phoneNumber: widget.phone,
      forceResendingToken: _resendToken,
      onCodeSent: (vid, token) {
        if (!mounted) return;
        setState(() {
          _verificationId = vid;
          _resendToken = token;
        });
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('OTP resent')),
        );
      },
      onError: (msg) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
      },
      onAutoVerified: (_) {},
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Verify OTP')),
      body: Padding(
        padding: const EdgeInsets.all(24.0),
        child: Column(
          children: [
            Text('Enter the 6-digit code sent to ${widget.phone}'),
            const SizedBox(height: 16),
            TextField(
              controller: _otpController,
              keyboardType: TextInputType.number,
              maxLength: 6,
              decoration: const InputDecoration(
                labelText: '6-digit OTP',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 24),
            _isLoading
                ? const CircularProgressIndicator()
                : SizedBox(
                    width: double.infinity,
                    height: 50,
                    child: ElevatedButton(
                      onPressed: _verifyOtp,
                      child: const Text('Verify & Continue'),
                    ),
                  ),
            const SizedBox(height: 12),
            TextButton(
              onPressed: _isLoading ? null : _resendOtp,
              child: const Text('Resend OTP'),
            ),
          ],
        ),
      ),
    );
  }
}
