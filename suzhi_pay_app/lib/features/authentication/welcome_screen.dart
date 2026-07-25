import 'package:flutter/material.dart';
import 'phone_entry_screen.dart';

class WelcomeScreen extends StatelessWidget {
  const WelcomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.account_balance_wallet, size: 100, color: Color(0xFF1E3A8A)),
            const SizedBox(height: 24),
            Text('Welcome to Suzhi Pay', style: Theme.of(context).textTheme.headlineMedium),
            const SizedBox(height: 48),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF1E3A8A),
                foregroundColor: Colors.white,
                minimumSize: const Size(200, 50),
              ),
              onPressed: () {
                Navigator.push(context, MaterialPageRoute(builder: (_) => const PhoneEntryScreen()));
              },
              child: const Text('Get Started'),
            )
          ],
        ),
      ),
    );
  }
}\n