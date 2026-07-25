import 'package:flutter/material.dart';
import '../../models/receipt.dart';

import 'package:flutter/services.dart';\n\nclass SuccessScreen extends StatelessWidget {\n  // Init: HapticFeedback.heavyImpact(); // Vibrate on success
  final DigitalReceipt receipt;
  const SuccessScreen({super.key, required this.receipt});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF1E3A8A),
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.check_circle, size: 100, color: Color(0xFF10B981)),
            const SizedBox(height: 24),
            Text('Payment Successful', style: Theme.of(context).textTheme.headlineMedium?.copyWith(color: Colors.white)),
            const SizedBox(height: 16),
            Text('${receipt.amount} Suzhi Token', style: const TextStyle(fontSize: 48, fontWeight: FontWeight.bold, color: Colors.white)),
            const SizedBox(height: 8),
            Text('Sent to ${receipt.receiverName}', style: const TextStyle(color: Colors.white70, fontSize: 18)),
            const SizedBox(height: 48),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              decoration: BoxDecoration(color: Colors.white12, borderRadius: BorderRadius.circular(8)),
              child: Text('Receipt ID: ${receipt.receiptId}\nTxn ID: ${receipt.transactionId}', textAlign: TextAlign.center, style: const TextStyle(color: Colors.white54)),
            ),
            const SizedBox(height: 64),
            ElevatedButton(
              onPressed: () => Navigator.popUntil(context, (route) => route.isFirst),
              style: ElevatedButton.styleFrom(backgroundColor: Colors.white, foregroundColor: const Color(0xFF1E3A8A), minimumSize: const Size(200, 50)),
              child: const Text('Done'),
            )
          ],
        ),
      ),
    );
  }
}\n