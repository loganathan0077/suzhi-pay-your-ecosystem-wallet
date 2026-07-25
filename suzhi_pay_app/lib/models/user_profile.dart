class UserProfile {
  final String name;
  final String suzhiId;
  final String photoUrl;
  final int unreadNotifications;
  
  UserProfile({required this.name, required this.suzhiId, required this.photoUrl, required this.unreadNotifications});
  
  factory UserProfile.fromJson(Map<String, dynamic> json) {
    return UserProfile(
      name: json['name'] ?? '',
      suzhiId: json['suzhiId'] ?? '',
      photoUrl: json['photoUrl'] ?? '',
      unreadNotifications: json['unreadNotifications'] ?? 0,
    );
  }
}\n