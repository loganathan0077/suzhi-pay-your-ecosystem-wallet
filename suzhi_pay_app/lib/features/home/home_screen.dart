import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../config/suzhi_theme.dart';
import '../../core/secure_storage.dart';
import '../authentication/welcome_screen.dart';
import 'providers/home_providers.dart';
import '../qr/scanner_screen.dart';
import '../merchant/onboarding/merchant_onboarding_screen.dart';
import '../notifications/notification_center_screen.dart';
import '../payment/send_screen.dart';
import '../qr/my_qr_screen.dart';

class HomeScreen extends ConsumerWidget {
  final VoidCallback? onSeeAllHistory;
  const HomeScreen({super.key, this.onSeeAllHistory});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final balanceAsync = ref.watch(balanceProvider);
    final balanceUpdatedAt = ref.watch(balanceUpdatedAtProvider);
    final profileAsync = ref.watch(profileProvider);
    final historyAsync = ref.watch(historyProvider);
    final suzhiIdAsync = ref.watch(suzhiIdProvider);
    final isOffline = balanceAsync.hasError;
    final colorScheme = Theme.of(context).colorScheme;

    return Scaffold(
      body: SafeArea(
        child: RefreshIndicator(
          color: colorScheme.primary,
          onRefresh: () async {
            ref.invalidate(balanceProvider);
            ref.invalidate(profileProvider);
            ref.invalidate(historyProvider);
          },
          child: ListView(
            padding: const EdgeInsets.all(20),
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Welcome back,',
                        style: TextStyle(color: SuzhiColors.textMuted, fontSize: 12),
                      ),
                      profileAsync.when(
                        data: (p) => Text(
                          p.name,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 18,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        loading: () => const Text('Loading...', style: TextStyle(color: Colors.white70)),
                        error: (_, __) => const Text('Suzhi Member', style: TextStyle(color: Colors.white70)),
                      ),
                    ],
                  ),
                  Row(
                    children: [
                      IconButton(
                        icon: Icon(Icons.refresh, color: colorScheme.onSurfaceVariant),
                        tooltip: 'Refresh',
                        onPressed: () {
                          ref.invalidate(balanceProvider);
                          ref.invalidate(profileProvider);
                          ref.invalidate(historyProvider);
                        },
                      ),
                      IconButton(
                        icon: Badge(
                          isLabelVisible:
                              (profileAsync.valueOrNull?.unreadNotifications ?? 0) > 0,
                          label: Text(
                            '${profileAsync.valueOrNull?.unreadNotifications ?? 0}',
                          ),
                          child: Icon(
                            Icons.notifications_outlined,
                            color: colorScheme.onSurfaceVariant,
                          ),
                        ),
                        tooltip: 'Notifications',
                        onPressed: () {
                          Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (_) => const NotificationCenterScreen(),
                            ),
                          );
                        },
                      ),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 16),
              if (isOffline)
                Container(
                  margin: const EdgeInsets.only(bottom: 12),
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: Colors.amber.withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: Colors.amber.withValues(alpha: 0.4)),
                  ),
                  child: const Text(
                    'Unable to reach Sui Testnet RPC. Pull to refresh.',
                    style: TextStyle(color: Colors.amber, fontSize: 12),
                  ),
                ),
              Container(
                padding: const EdgeInsets.all(22),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [Color(0xFF0F3D2B), Color(0xFF092419)],
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                  ),
                  borderRadius: BorderRadius.circular(24),
                  border: Border.all(color: SuzhiColors.emeraldBorder),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'SUZHI WALLET BALANCE',
                          style: TextStyle(
                            color: SuzhiColors.textMuted,
                            fontSize: 11,
                            letterSpacing: 1.2,
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                          decoration: BoxDecoration(
                            color: (balanceAsync.hasError
                                    ? colorScheme.error
                                    : SuzhiColors.goldAccent)
                                .withValues(alpha: 0.2),
                            borderRadius: BorderRadius.circular(999),
                          ),
                          child: Text(
                            balanceAsync.hasError
                                ? 'TESTNET • OFFLINE'
                                : (balanceAsync.isLoading
                                    ? 'TESTNET • SYNCING'
                                    : 'TESTNET • LIVE'),
                            style: TextStyle(
                              color: balanceAsync.hasError
                                  ? colorScheme.error
                                  : SuzhiColors.goldAccent,
                              fontSize: 10,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    balanceAsync.when(
                      skipLoadingOnRefresh: false,
                      skipError: false,
                      data: (b) => Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            crossAxisAlignment: CrossAxisAlignment.baseline,
                            textBaseline: TextBaseline.alphabetic,
                            children: [
                              Text(
                                b,
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 34,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                              const SizedBox(width: 8),
                              const Text(
                                'SUZHI',
                                style: TextStyle(
                                  color: SuzhiColors.goldAccent,
                                  fontSize: 16,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                            ],
                          ),
                          if (balanceUpdatedAt != null) ...[
                            const SizedBox(height: 4),
                            Text(
                              'Updated ${balanceUpdatedAt.hour.toString().padLeft(2, '0')}:${balanceUpdatedAt.minute.toString().padLeft(2, '0')}',
                              style: const TextStyle(
                                color: SuzhiColors.textMuted,
                                fontSize: 11,
                              ),
                            ),
                          ],
                        ],
                      ),
                      loading: () => SizedBox(
                        height: 36,
                        child: Center(child: CircularProgressIndicator(color: colorScheme.primary)),
                      ),
                      error: (err, _) {
                        final isForbidden =
                            (err is DioException && err.response?.statusCode == 403) ||
                                err.toString().contains('403') ||
                                err.toString().contains('mismatch');
                        return Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              isForbidden
                                  ? 'Session mismatch — please sign in again'
                                  : 'Unavailable',
                              style: TextStyle(
                                color: Colors.white70,
                                fontSize: isForbidden ? 15 : 24,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            const SizedBox(height: 8),
                            if (isForbidden)
                              OutlinedButton(
                                onPressed: () async {
                                  await SecureStorage.clearAll();
                                  if (!context.mounted) return;
                                  Navigator.pushAndRemoveUntil(
                                    context,
                                    MaterialPageRoute(
                                      builder: (_) => const WelcomeScreen(),
                                    ),
                                    (route) => false,
                                  );
                                },
                                child: const Text('Sign Out'),
                              )
                            else
                              TextButton(
                                onPressed: () => ref.invalidate(balanceProvider),
                                child: const Text('Retry'),
                              ),
                          ],
                        );
                      },
                    ),
                    const SizedBox(height: 14),
                    InkWell(
                      onTap: () {
                        final id = suzhiIdAsync.valueOrNull;
                        if (id != null && id.isNotEmpty) {
                          Clipboard.setData(ClipboardData(text: id));
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(content: Text('Suzhi ID copied')),
                          );
                        }
                      },
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                        decoration: BoxDecoration(
                          color: Colors.black26,
                          borderRadius: BorderRadius.circular(999),
                          border: Border.all(color: SuzhiColors.emeraldBorder),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(
                              suzhiIdAsync.valueOrNull ?? 'Unavailable',
                              style: const TextStyle(color: SuzhiColors.textMuted, fontSize: 12),
                            ),
                            const SizedBox(width: 6),
                            const Icon(Icons.copy, size: 14, color: SuzhiColors.textMuted),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  _QuickAction(
                    icon: Icons.qr_code_scanner,
                    label: 'Scan & Pay',
                    onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const ScannerScreen())),
                  ),
                  _QuickAction(
                    icon: Icons.send_rounded,
                    label: 'Send',
                    onTap: () => Navigator.push(
                      context,
                      MaterialPageRoute(builder: (_) => const SendScreen()),
                    ),
                  ),
                  _QuickAction(
                    icon: Icons.qr_code_rounded,
                    label: 'Receive',
                    onTap: () => Navigator.push(
                      context,
                      MaterialPageRoute(builder: (_) => const MyQrScreen()),
                    ),
                  ),
                  _QuickAction(
                    icon: Icons.storefront_rounded,
                    label: 'Merchant',
                    onTap: () => Navigator.push(
                      context,
                      MaterialPageRoute(builder: (_) => const MerchantOnboardingScreen()),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 24),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'Recent Transactions',
                    style: TextStyle(color: colorScheme.onSurface, fontSize: 16, fontWeight: FontWeight.w600),
                  ),
                  TextButton(
                    onPressed: onSeeAllHistory,
                    child: Text('See All', style: TextStyle(color: colorScheme.primary)),
                  ),
                ],
              ),
              historyAsync.when(
                data: (txs) {
                  if (txs.isEmpty) {
                    return Padding(
                      padding: const EdgeInsets.symmetric(vertical: 16),
                      child: Text(
                        'No transactions yet.',
                        style: TextStyle(color: colorScheme.onSurfaceVariant),
                      ),
                    );
                  }
                  return Column(
                    children: txs.take(5).map((tx) {
                      return ListTile(
                        contentPadding: EdgeInsets.zero,
                        leading: CircleAvatar(
                          backgroundColor: colorScheme.surface,
                          child: Icon(Icons.swap_horiz, color: colorScheme.primary),
                        ),
                        title: Text(tx.receiver, style: TextStyle(color: colorScheme.onSurface, fontSize: 14)),
                        subtitle: Text(tx.status, style: TextStyle(color: colorScheme.onSurfaceVariant, fontSize: 12)),
                        trailing: Text(
                          '${tx.amount} SUZHI',
                          style: TextStyle(color: colorScheme.secondary, fontWeight: FontWeight.bold),
                        ),
                      );
                    }).toList(),
                  );
                },
                loading: () => Center(child: CircularProgressIndicator(color: colorScheme.primary)),
                error: (_, __) => Text('Unable to load transactions', style: TextStyle(color: colorScheme.onSurfaceVariant)),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _QuickAction extends StatelessWidget {
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  const _QuickAction({required this.icon, required this.label, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(16),
      child: Column(
        children: [
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: colorScheme.surface,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: colorScheme.outline),
            ),
            child: Icon(icon, color: colorScheme.primary),
          ),
          const SizedBox(height: 6),
          Text(label, style: TextStyle(color: colorScheme.onSurfaceVariant, fontSize: 12)),
        ],
      ),
    );
  }
}
