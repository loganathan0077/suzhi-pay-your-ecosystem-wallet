import 'package:flutter/material.dart';
import '../../../core/api_client.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../home/providers/home_providers.dart';

class MerchantOnboardingScreen extends ConsumerStatefulWidget {
  const MerchantOnboardingScreen({super.key});
  @override
  ConsumerState<MerchantOnboardingScreen> createState() => _MerchantOnboardingScreenState();
}

class _MerchantOnboardingScreenState extends ConsumerState<MerchantOnboardingScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _categoryController = TextEditingController();
  final _addressController = TextEditingController();
  bool _isLoading = false;

  Future<void> _submitRegistration() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _isLoading = true);
    try {
      final suzhiId = ref.read(suzhiIdProvider);
      final res = await ApiClient.dio.post('/merchant/register', data: {
        'ownerSuzhiId': suzhiId,
        'businessName': _nameController.text,
        'category': _categoryController.text,
        'address': _addressController.text,
        'settlementPreference': 'daily'
      });

      if (res.data['success']) {
        if (!mounted) return;
        showDialog(
          context: context,
          builder: (_) => AlertDialog(
            title: const Text('Application Submitted'),
            content: Text('Your Merchant ID is ${res.data['merchant']['merchantId']}.\n\nStatus: PENDING VERIFICATION.'),
            actions: [
              TextButton(onPressed: () => Navigator.popUntil(context, (r) => r.isFirst), child: const Text('OK'))
            ],
          )
        );
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: $e')));
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Become a Merchant'), backgroundColor: const Color(0xFF0F172A), foregroundColor: Colors.white),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.all(24.0),
          children: [
            const Icon(Icons.storefront, size: 64, color: Color(0xFF0F172A)),
            const SizedBox(height: 16),
            const Text('Join the Suzhi Merchant Network', textAlign: TextAlign.center, style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
            const SizedBox(height: 32),
            TextFormField(
              controller: _nameController,
              decoration: const InputDecoration(labelText: 'Business Name', border: OutlineInputBorder()),
              validator: (v) => v!.isEmpty ? 'Required' : null,
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: _categoryController,
              decoration: const InputDecoration(labelText: 'Business Category (e.g. Retail, Cafe)', border: OutlineInputBorder()),
              validator: (v) => v!.isEmpty ? 'Required' : null,
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: _addressController,
              decoration: const InputDecoration(labelText: 'Store Address', border: OutlineInputBorder()),
              maxLines: 3,
            ),
            const SizedBox(height: 32),
            _isLoading 
              ? const Center(child: CircularProgressIndicator())
              : ElevatedButton(
                  style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF0F172A), foregroundColor: Colors.white, minimumSize: const Size(double.infinity, 50)),
                  onPressed: _submitRegistration,
                  child: const Text('Submit Application'),
                )
          ],
        ),
      ),
    );
  }
}\n