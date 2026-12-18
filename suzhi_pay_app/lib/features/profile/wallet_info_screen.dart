import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../home/providers/home_providers.dart';

String shortenWalletAddress(String? address) {
  if (address == null || address.isEmpty) return 'Unavailable';
  if (address.length <= 12) return address;
  return '${address.substring(0, 6)}...${address.substring(address.length - 4)}';
}

class WalletInfoScreen extends ConsumerWidget {
  const WalletInfoScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final suzhiIdAsync = ref.watch(suzhiIdProvider);
    final profileAsync = ref.watch(profileProvider);
    final balanceAsync = ref.watch(balanceProvider);
    final colorScheme = Theme.of(context).colorScheme;
    final walletAddress = profileAsync.valueOrNull?.walletAddress;

    return Scaffold(
      appBar: AppBar(title: const Text('Wallet Information')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: colorScheme.surface,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: colorScheme.outline),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Suzhi Custodial Wallet',
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                ),
                const Divider(height: 24),
                _infoRow(
                  'Account Name',
                  profileAsync.valueOrNull?.name ?? 'Unavailable',
                  colorScheme,
                ),
                _infoRow(
                  'Suzhi ID',
                  suzhiIdAsync.valueOrNull ?? 'Unavailable',
                  colorScheme,
                  onCopy: suzhiIdAsync.valueOrNull != null
                      ? () {
                          Clipboard.setData(
                            ClipboardData(text: suzhiIdAsync.valueOrNull!),
                          );
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(content: Text('Suzhi ID copied')),
                          );
                        }
                      : null,
                ),
                _infoRow(
                  'Wallet Address',
                  shortenWalletAddress(walletAddress),
                  colorScheme,
                  onCopy: (walletAddress != null && walletAddress.isNotEmpty)
                      ? () {
                          Clipboard.setData(ClipboardData(text: walletAddress));
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(content: Text('Wallet address copied')),
                          );
                        }
                      : null,
                ),
                _infoRow('Network', 'Sui Testnet', colorScheme),
                _infoRow('Coin Type', 'SUZHI Token (9 decimals)', colorScheme),
                _infoRow('Wallet Status', 'Active • Custodial', colorScheme),
                _infoRow(
                  'Current Balance',
                  balanceAsync.when(
                    data: (b) => '$b SUZHI',
                    loading: () => 'Loading...',
                    error: (_, __) => 'Unavailable',
                  ),
                  colorScheme,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _infoRow(
    String label,
    String value,
    ColorScheme colorScheme, {
    VoidCallback? onCopy,
  }) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: TextStyle(color: colorScheme.onSurfaceVariant, fontSize: 13),
          ),
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                value,
                style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13),
              ),
              if (onCopy != null) ...[
                const SizedBox(width: 6),
                InkWell(
                  onTap: onCopy,
                  child: Icon(Icons.copy, size: 15, color: colorScheme.primary),
                ),
              ],
            ],
          ),
        ],
      ),
    );
  }
}
