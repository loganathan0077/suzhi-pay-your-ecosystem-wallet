class UserProfile {
  final String name;
  final String suzhiId;
  final String photoUrl;
  final int unreadNotifications;
  final String? walletAddress;

  UserProfile({
    required this.name,
    required this.suzhiId,
    required this.photoUrl,
    required this.unreadNotifications,
    this.walletAddress,
  });

  factory UserProfile.fromJson(Map<String, dynamic> json) {
    return UserProfile(
      name: json['name'] ?? 'User',
      suzhiId: json['suzhiId'] ?? '',
      photoUrl: json['photoUrl'] ?? '',
      unreadNotifications: json['unreadNotifications'] ?? 0,
      walletAddress: (json['walletAddress'] ?? json['wallet_address']) as String?,
    );
  }
}
