import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../home/providers/home_providers.dart';
import '../../models/transaction.dart';

class TransactionsScreen extends ConsumerStatefulWidget {
  const TransactionsScreen({super.key});
  @override
  ConsumerState<TransactionsScreen> createState() => _TransactionsScreenState();
}

class _TransactionsScreenState extends ConsumerState<TransactionsScreen> {
  String _filter = 'All';

  void _showReceiptSheet(Transaction txn) {
    showModalBottomSheet(
      context: context,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (_) => Padding(
        padding: const EdgeInsets.all(24.0),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Center(child: Text('Digital Receipt', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold))),
            const Divider(height: 32),
            _receiptRow('Transaction ID', txn.txnId),
            _receiptRow('Amount', '${txn.amount} Suzhi Token'),
            _receiptRow('Date', txn.timestamp),
            _receiptRow('Status', txn.status),
            const SizedBox(height: 24),
            Center(
              child: ElevatedButton.icon(
                onPressed: () => Navigator.pop(context),
                icon: const Icon(Icons.share),
                label: const Text('Share Receipt'),
              ),
            )
          ],
        ),
      ),
    );
  }

  Widget _receiptRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: const TextStyle(color: Colors.grey)),
          Text(value, style: const TextStyle(fontWeight: FontWeight.bold)),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final historyAsync = ref.watch(historyProvider);
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(title: const Text('Transaction History')),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(16.0),
            child: SearchBar(
              hintText: 'Search by Name, Txn ID...',
              leading: const Icon(Icons.search),
              elevation: MaterialStateProperty.all(0),
              backgroundColor: MaterialStateProperty.all(Colors.grey.shade100),
            ),
          ),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(
              children: ['All', 'Sent', 'Received', 'Failed'].map((f) => Padding(
                padding: const EdgeInsets.only(right: 8),
                child: FilterChip(
                  label: Text(f),
                  selected: _filter == f,
                  onSelected: (val) => setState(() => _filter = f),
                  selectedColor: const Color(0xFF1E3A8A).withOpacity(0.2),
                ),
              )).toList(),
            ),
          ),
          const SizedBox(height: 16),
          Expanded(
            child: historyAsync.when(
              data: (txns) {
                // Apply mock filtering locally for demo
                final filtered = txns.where((t) {
                  if (_filter == 'All') return true;
                  if (_filter == 'Sent' && t.sender == 'SZ-10000001') return true;
                  if (_filter == 'Received' && t.receiver == 'SZ-10000001') return true;
                  if (_filter == 'Failed' && t.status != 'SUCCESS') return true;
                  return false;
                }).toList();

                if (filtered.isEmpty) return Center(child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [const Icon(Icons.search_off, size: 64, color: Colors.grey), const SizedBox(height: 16), const Text('No transactions found', style: TextStyle(fontSize: 18, color: Colors.grey))]));

                return ListView.builder(
                  itemCount: filtered.length,
                  itemBuilder: (context, index) {
                    final t = filtered[index];
                    final isSent = t.sender == 'SZ-10000001';
                    return ListTile(
                      onTap: () => _showReceiptSheet(t),
                      leading: CircleAvatar(
                        backgroundColor: isSent ? Colors.red.shade100 : Colors.green.shade100,
                        child: Icon(isSent ? Icons.arrow_upward : Icons.arrow_downward, color: isSent ? Colors.red : Colors.green)
                      ),
                      title: Text(isSent ? 'Sent to ${t.receiver}' : 'Received from ${t.sender}'),
                      subtitle: Text(t.timestamp.substring(0, 10)),
                      trailing: Text('${isSent ? '-' : '+'}${t.amount} Suzhi Token', style: TextStyle(fontWeight: FontWeight.bold, color: isSent ? Colors.red : Colors.green)),
                    );
                  },
                );
              },
              loading: () => ListView.builder(itemCount: 5, itemBuilder: (c, i) => ListTile(leading: const CircleAvatar(backgroundColor: Colors.black12), title: Container(height: 16, width: 100, color: Colors.black12), subtitle: Container(height: 12, width: 60, color: Colors.black12))), // Mock Shimmer
              error: (e, _) => Center(child: Text('Error: $e')),
            ),
          ),
        ],
      ),
    );
  }
}\n