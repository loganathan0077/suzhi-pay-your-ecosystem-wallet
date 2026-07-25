class UserSettings {
  final String phone;
  final String email;
  final String memberSince;
  final bool isVerified;
  final Map<String, dynamic> preferences;
  final Map<String, dynamic> security;

  UserSettings.fromJson(Map<String, dynamic> json)
      : phone = json['phone'] ?? '',
        email = json['email'] ?? '',
        memberSince = json['memberSince'] ?? '',
        isVerified = json['isVerified'] ?? false,
        preferences = json['preferences'] ?? {},
        security = json['security'] ?? {};
}\n