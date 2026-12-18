import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:suzhi_pay_app/core/firebase_service.dart';
import 'package:suzhi_pay_app/features/authentication/otp_verification_screen.dart';

void main() {
  test('FirebasePhoneAuthService.mapAuthError maps Firebase error codes cleanly', () {
    expect(
      FirebasePhoneAuthService.mapAuthError('invalid-verification-code'),
      'Invalid OTP code. Please check and try again.',
    );
    expect(
      FirebasePhoneAuthService.mapAuthError('session-expired'),
      'OTP session expired. Please request a new code.',
    );
    expect(
      FirebasePhoneAuthService.mapAuthError('too-many-requests'),
      'Too many attempts. Please wait before trying again.',
    );
    expect(
      FirebasePhoneAuthService.mapAuthError('network-request-failed'),
      'Network error. Please check your connection.',
    );
  });

  test('mapBackendAuthError maps 401, 404, 409, and network errors cleanly', () {
    final req = RequestOptions(path: '/auth/firebase');
    expect(
      mapBackendAuthError(DioException(
        requestOptions: req,
        response: Response(requestOptions: req, statusCode: 401),
      )),
      'Authentication verification failed. Please try again or contact support.',
    );
    expect(
      mapBackendAuthError(DioException(
        requestOptions: req,
        response: Response(requestOptions: req, statusCode: 404),
      )),
      'No existing Suzhi account is linked to this verified phone number.',
    );
    expect(
      mapBackendAuthError(DioException(
        requestOptions: req,
        response: Response(requestOptions: req, statusCode: 409),
      )),
      'Account identity conflict. Please contact support.',
    );
    expect(
      mapBackendAuthError(DioException(
        requestOptions: req,
        type: DioExceptionType.connectionError,
      )),
      'Unable to connect to Suzhi Pay server.',
    );
  });
}
