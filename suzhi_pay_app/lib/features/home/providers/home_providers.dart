import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/api_client.dart';
import '../../../models/user_profile.dart';
import '../../../models/transaction.dart';

final suzhiIdProvider = StateProvider<String>((ref) => 'SZ-10000001');

final profileProvider = FutureProvider<UserProfile>((ref) async {
  final id = ref.watch(suzhiIdProvider);
  final res = await ApiClient.dio.get('/user/profile/$id');
  return UserProfile.fromJson(res.data['profile']);
});

final balanceProvider = FutureProvider<String>((ref) async {
  final id = ref.watch(suzhiIdProvider);
  final res = await ApiClient.dio.get('/wallet/balance/$id');
  return res.data['balance'].toString();
});

final historyProvider = FutureProvider<List<Transaction>>((ref) async {
  final id = ref.watch(suzhiIdProvider);
  final res = await ApiClient.dio.get('/transaction/history/$id');
  return (res.data['transactions'] as List).map((t) => Transaction.fromJson(t)).toList();
});\n