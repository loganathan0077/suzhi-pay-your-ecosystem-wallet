
import 'package:flutter/foundation.dart';

class MonitoringService {
  static void logCrash(dynamic error, StackTrace stackTrace) {
    if (kReleaseMode) {
      // In production, send this to Crashlytics, Sentry, or DataDog
      // CRITICAL: Filter stack traces for sensitive data before transmitting
      debugPrint('[CRASHLYTICS] Logged fatal error: $error');
    }
  }

  static void logApiLatency(String endpoint, int durationMs) {
    if (kReleaseMode && durationMs > 1000) {
      // Log slow API calls for performance monitoring
      debugPrint('[PERF] Warning: $endpoint took ${durationMs}ms');
    }
  }

  static void logPaymentFailure(String errorCode) {
    // Send to analytics to track funnel drop-off
    debugPrint('[ANALYTICS] Payment failed: $errorCode');
  }
}
