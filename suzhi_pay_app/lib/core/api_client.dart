import '../config/security_config.dart';
import 'package:dio/dio.dart';
import 'auth_interceptor.dart';

class ApiClient {
  static final Dio dio = _createDio();

  static Dio _createDio() {
    final d = Dio(BaseOptions(
      baseUrl: 'http://localhost:3001/api/v1',
      connectTimeout: const Duration(seconds: 5),
      receiveTimeout: const Duration(seconds: 3),
    ));
    d.interceptors.add(AuthInterceptor());
    return d;
  }
}\n