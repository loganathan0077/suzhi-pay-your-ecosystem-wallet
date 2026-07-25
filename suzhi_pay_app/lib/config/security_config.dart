
class SecurityConfig {
  /// Toggle to true in production to prevent screenshots on the Payment & Profile screens
  static const bool disableScreenshots = true;

  /// In a real app, inject the SHA-256 hash of your API's SSL certificate here
  static const List<String> pinnedCertificates = [
    'sha256/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA='
  ];
  
  /// (V2 Feature) Toggle to true to crash/exit app if device is jailbroken
  static const bool rejectJailbreak = false;
}
