import 'package:flutter/material.dart';
import '../../core/api_client.dart';
import '../payment/confirmation_screen.dart';
// Note: Pretend mobile_scanner is imported

class ScannerScreen extends StatefulWidget {
  const ScannerScreen({super.key});
  @override
  State<ScannerScreen> createState() => _ScannerScreenState();
}

class _ScannerScreenState extends State<ScannerScreen> {
  bool _isProcessing = false;

  void _onDetect(String barcode) async {
    if (_isProcessing) return;
    setState(() => _isProcessing = true);

    try {
      final res = await ApiClient.dio.post('/qr/resolve', data: {'qrData': barcode});
      if (res.data['success']) {
        if (!mounted) return;
        Navigator.pushReplacement(context, MaterialPageRoute(
          builder: (_) => ConfirmationScreen(intent: res.data['intent']),
        ));
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Invalid or Expired QR')));
      setState(() => _isProcessing = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Scan & Pay')),
      body: Stack(
        children: [
          // Mock Camera View
          Container(color: Colors.black87),
          Center(
            child: Container(
              width: 250, height: 250,
              decoration: BoxDecoration(
                border: Border.all(color: const Color(0xFF1E3A8A), width: 4),
                borderRadius: BorderRadius.circular(16),
              ),
            ),
          ),
          if (_isProcessing) const Center(child: CircularProgressIndicator()),
          Positioned(
            bottom: 48, left: 0, right: 0,
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                IconButton(icon: const Icon(Icons.flash_on, color: Colors.white, size: 32), onPressed: () {}),
                const SizedBox(width: 48),
                IconButton(icon: const Icon(Icons.qr_code, color: Colors.white, size: 32), onPressed: () {}),
              ],
            ),
          ),
          // Mock trigger button since we don't have camera stream
          Positioned(
            top: 24, right: 24,
            child: ElevatedButton(
              onPressed: () => _onDetect('suzhi://pay?to=SZ-10000002&type=merchant'),
              child: const Text('Mock Scan Merchant'),
            )
          )
        ],
      ),
    );
  }
}\n