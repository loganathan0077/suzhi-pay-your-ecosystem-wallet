import 'package:dio/dio.dart';

class OfflineInterceptor extends Interceptor {
  @override
  void onError(DioException err, ErrorInterceptorHandler handler) {
    // Simulating offline detection if network fails
    if (err.type == DioExceptionType.connectionTimeout || 
        err.type == DioExceptionType.receiveTimeout || 
        err.type == DioExceptionType.unknown) {
        
        final newErr = DioException(
          requestOptions: err.requestOptions,
          error: 'No Internet Connection. Displaying cached data.',
          type: DioExceptionType.connectionError,
        );
        return handler.next(newErr);
    }
    return handler.next(err);
  }
}\n