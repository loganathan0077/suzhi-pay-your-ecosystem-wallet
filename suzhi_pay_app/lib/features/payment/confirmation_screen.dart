import 'package:flutter/material.dart';
import '../../core/api_client.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../home/providers/home_providers.dart';
import 'success_screen.dart';
import '../../models/receipt.dart';

class ConfirmationScreen extends ConsumerStatefulWidget {
  final Map<String, dynamic> intentData; // From /qr/resolve
  const ConfirmationScreen({super.key, required this.intentData});
  @override
  ConsumerState<ConfirmationScreen> createState() => _ConfirmationScreenState();
}

class _ConfirmationScreenState extends ConsumerState<ConfirmationScreen> {
  late TextEditingController _amtController;
  bool _isProcessing = false;

  @override
  void initState() {
    super.initState();
    _amtController = TextEditingController(text: widget.intentData['amount']?.toString() ?? '');
  }

  Future<void> _processPayment() async {
    if (_amtController.text.isEmpty) return;
    setState(() => _isProcessing = true);
    try {
      final senderId = ref.read(suzhiIdProvider);
      
      // Step 1: Create Intent
      final intentRes = await ApiClient.dio.post('/transaction/intent', data: {
        'senderSuzhiId': senderId,
        'receiverSuzhiId': widget.intentData['recipientId'],
        'amount': int.parse(_amtController.text),
        'qrType': widget.intentData['type']
      });
      
      final String intentId = intentRes.data['intent']['intentId'];

      // Step 2: Execute Intent
      final execRes = await ApiClient.dio.post('/transaction/execute', data: {
        'intentId': intentId,
        'authProof': 'valid_biometric_token'
      });

      if (execRes.data['success']) {
        final receipt = DigitalReceipt.fromJson(execRes.data['receipt']);
        if (!mounted) return;
        Navigator.pushReplacement(context, MaterialPageRoute(builder: (_) => SuccessScreen(receipt: receipt)));
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Payment Failed: ${e.toString()}')));
    } finally {
      if (mounted) setState(() => _isProcessing = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Confirm Payment')),
      body: Padding(
        padding: const EdgeInsets.all(24.0),
        child: Column(
          children: [
            CircleAvatar(radius: 40, backgroundColor: const Color(0xFF1E3A8A), child: Text(widget.intentData['recipientName'][0], style: const TextStyle(color: Colors.white, fontSize: 24))),
            const SizedBox(height: 16),
            Text(widget.intentData['recipientName'], style: Theme.of(context).textTheme.titleLarge),
            Text(widget.intentData['recipientId'], style: const TextStyle(color: Colors.grey)),
            const SizedBox(height: 32),
            TextField(
              controller: _amtController,
              enabled: !widget.intentData['isAmountLocked'],
              keyboardType: TextInputType.number,
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 48, fontWeight: FontWeight.bold),
              decoration: const InputDecoration(border: InputBorder.none, prefixText: 'Suzhi Token '),
            ),
            const Spacer(),
            if (_isProcessing) const CircularProgressIndicator()
            else ElevatedButton(
              style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF1E3A8A), foregroundColor: Colors.white, minimumSize: const Size(double.infinity, 56)),
              onPressed: _processPayment,
              child: const Text('Pay Securely'),
            )
          ],
        ),
      ),
    );
  }
}\n