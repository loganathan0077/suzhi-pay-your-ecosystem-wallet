import 'package:dio/dio.dart';
import 'secure_storage.dart';
import 'api_client.dart';

class AuthInterceptor extends Interceptor {
  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) async {
    final token = await SecureStorage.getAccessToken();
    if (token != null) {
      options.headers['Authorization'] = 'Bearer $token';
    }
    return handler.next(options);
  }

  @override
  void onError(DioException err, ErrorInterceptorHandler handler) async {
    if (err.response?.statusCode == 401) {
      // Token expired, attempt refresh
      final refreshToken = await SecureStorage.getRefreshToken();
      if (refreshToken != null) {
        try {
          final res = await Dio().post(
            'http://localhost:3001/api/v1/auth/refresh',
            data: {'refreshToken': refreshToken},
          );
          
          if (res.data['success']) {
            final newAccess = res.data['accessToken'];
            final newRefresh = res.data['refreshToken'];
            await SecureStorage.saveTokens(newAccess, newRefresh);

            // Retry original request
            final opts = err.requestOptions;
            opts.headers['Authorization'] = 'Bearer $newAccess';
            final retry = await Dio().fetch(opts);
            return handler.resolve(retry);
          }
        } catch (e) {
          // Refresh failed, clear tokens and force logout
          await SecureStorage.clearAll();
          // TODO: Navigate to LoginScreen
        }
      } else {
        await SecureStorage.clearAll();
      }
    }
    
    // Handle Network Errors
    if (err.type == DioExceptionType.connectionTimeout || err.type == DioExceptionType.connectionError) {
      // Broadcast no internet error
    }

    return handler.next(err);
  }
}\n