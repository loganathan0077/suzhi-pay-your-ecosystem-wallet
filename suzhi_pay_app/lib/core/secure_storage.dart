import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class SecureStorage {
  static const _storage = FlutterSecureStorage();

  static Future<void> saveTokens(String accessToken, String refreshToken) async {
    await _storage.write(key: 'access_token', value: accessToken);
    await _storage.write(key: 'refresh_token', value: refreshToken);
  }

  static Future<String?> getAccessToken() async => await _storage.read(key: 'access_token');
  static Future<String?> getRefreshToken() async => await _storage.read(key: 'refresh_token');

  static Future<void> clearAll() async {
    await _storage.deleteAll();
  }
}\n