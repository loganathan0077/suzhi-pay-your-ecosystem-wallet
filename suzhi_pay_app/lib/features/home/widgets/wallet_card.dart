import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../providers/home_providers.dart';

class WalletCard extends ConsumerStatefulWidget {
  const WalletCard({super.key});
  @override
  ConsumerState<WalletCard> createState() => _WalletCardState();
}

class _WalletCardState extends ConsumerState<WalletCard> {
  bool _obscureBalance = false;

  @override
  Widget build(BuildContext context) {
    final balanceAsync = ref.watch(balanceProvider);
    final theme = Theme.of(context);

    return Container(
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: const Color(0xFF1E3A8A), // Indigo
        borderRadius: BorderRadius.circular(24),
        boxShadow: [
          BoxShadow(color: Colors.black.withOpacity(0.1), blurRadius: 20, offset: const Offset(0, 10)),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text('Suzhi Token Balance', style: theme.textTheme.bodyMedium?.copyWith(color: Colors.white70)),
              IconButton(
                icon: Icon(_obscureBalance ? Icons.visibility_off : Icons.visibility, color: Colors.white70),
                onPressed: () => setState(() => _obscureBalance = !_obscureBalance),
              ),
            ],
          ),
          balanceAsync.when(
            data: (val) => Text(_obscureBalance ? '****' : '$val SZT', style: theme.textTheme.displayMedium?.copyWith(color: Colors.white, fontWeight: FontWeight.bold)),
            loading: () => const CircularProgressIndicator(color: Colors.white),
            error: (err, _) => const Text('Error loading', style: TextStyle(color: Colors.red)),
          ),
          const SizedBox(height: 24),
          const Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text('Powered by Suzhi Network', style: TextStyle(color: Colors.white54, fontSize: 12)),
              Icon(Icons.refresh, color: Colors.white54, size: 16),
            ],
          )
        ],
      ),
    );
  }
}\n