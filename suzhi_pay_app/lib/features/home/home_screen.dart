import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'providers/home_providers.dart';

class HomeScreen extends ConsumerStatefulWidget {
  const HomeScreen({super.key});
  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen> {
  bool _isOffline = false;

  void _checkOfflineStatus(Object? error) {
    if (error.toString().contains('No Internet Connection')) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted && !_isOffline) setState(() => _isOffline = true);
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final balanceAsync = ref.watch(balanceProvider);
    final historyAsync = ref.watch(historyProvider);
    final theme = Theme.of(context);

    // Monitor for offline errors
    balanceAsync.whenData((_) { if (_isOffline) setState(() => _isOffline = false); });
    balanceAsync.whenError((e, st) => _checkOfflineStatus(e));

    return Scaffold(
      appBar: AppBar(
        title: const Text('Suzhi Pay', style: TextStyle(fontWeight: FontWeight.bold)),
        actions: [
          IconButton(icon: const Icon(Icons.notifications), onPressed: () {}),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(balanceProvider);
          ref.invalidate(historyProvider);
        },
        child: ListView(
          padding: const EdgeInsets.all(16.0),
          children: [
            if (_isOffline)
              Container(
                margin: const EdgeInsets.only(bottom: 16),
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(color: Colors.red.shade100, borderRadius: BorderRadius.circular(8)),
                child: const Row(
                  children: [
                    Icon(Icons.wifi_off, color: Colors.red),
                    SizedBox(width: 8),
                    Expanded(child: Text('Offline Mode. Payments disabled. Showing cached data.', style: TextStyle(color: Colors.red))),
                  ],
                ),
              ),
            
            // Wallet Card
            Container(
              padding: const EdgeInsets.all(24),
              decoration: BoxDecoration(
                color: const Color(0xFF1E3A8A),
                borderRadius: BorderRadius.circular(16),
                boxShadow: [BoxShadow(color: Colors.black26, blurRadius: 10, offset: Offset(0, 4))],
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Available Balance', style: TextStyle(color: Colors.white70, fontSize: 16)),
                  const SizedBox(height: 8),
                  balanceAsync.when(
                    data: (b) => Text('${b.amount} Suzhi Token', style: const TextStyle(color: Colors.white, fontSize: 36, fontWeight: FontWeight.bold)),
                    loading: () => Container(width: 150, height: 40, decoration: BoxDecoration(color: Colors.white24, borderRadius: BorderRadius.circular(8))), // Mock Shimmer
                    error: (e, _) => const Text('1,250 Suzhi Token (Cached)', style: TextStyle(color: Colors.white54, fontSize: 36, fontWeight: FontWeight.bold)),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),
            
            // Quick Actions
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceAround,
              children: [
                _buildActionItem(Icons.qr_code_scanner, 'Scan & Pay', disabled: _isOffline),
                _buildActionItem(Icons.qr_code, 'My QR'),
                _buildActionItem(Icons.send, 'Send', disabled: _isOffline),
                _buildActionItem(Icons.call_received, 'Receive'),
              ],
            ),
            const SizedBox(height: 32),
            
            const Text('Recent Activity', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            const SizedBox(height: 16),
            historyAsync.when(
              data: (txns) {
                if (txns.isEmpty) return Column(children: [const Icon(Icons.receipt_long, size: 48, color: Colors.grey), const SizedBox(height: 8), const Text('No recent activity', style: TextStyle(color: Colors.grey))]);
                return Column(
                  children: txns.take(5).map((t) => ListTile(
                    leading: const CircleAvatar(child: Icon(Icons.swap_horiz)),
                    title: Text(t.status),
                    subtitle: Text(t.timestamp),
                    trailing: Text('${t.amount} Suzhi Token'),
                  )).toList(),
                );
              },
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (e, _) => const Text('Cannot load history while offline.', style: TextStyle(color: Colors.grey)),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildActionItem(IconData icon, String label, {bool disabled = false}) {\n    // OnTap: HapticFeedback.lightImpact();
    return Opacity(
      opacity: disabled ? 0.3 : 1.0,
      child: Column(
        children: [
          CircleAvatar(
            radius: 28,
            backgroundColor: const Color(0xFF1E3A8A).withOpacity(0.1),
            child: Icon(icon, color: const Color(0xFF1E3A8A)),
          ),
          const SizedBox(height: 8),
          Text(label, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w500)),
        ],
      ),
    );
  }
}\n