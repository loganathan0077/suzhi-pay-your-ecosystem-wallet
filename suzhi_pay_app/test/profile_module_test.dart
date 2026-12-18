import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:suzhi_pay_app/features/home/providers/home_providers.dart';
import 'package:suzhi_pay_app/features/profile/edit_profile_screen.dart';
import 'package:suzhi_pay_app/features/profile/wallet_info_screen.dart';
import 'package:suzhi_pay_app/models/user_profile.dart';

void main() {
  testWidgets('EditProfileScreen validates empty full name',
      (WidgetTester tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          profileProvider.overrideWith(
            (ref) async => UserProfile(
              name: 'Aarav',
              suzhiId: 'suzhi_123',
              photoUrl: '',
              unreadNotifications: 0,
            ),
          ),
        ],
        child: const MaterialApp(home: EditProfileScreen()),
      ),
    );

    await tester.pumpAndSettle();

    await tester.enterText(find.byType(TextFormField).first, '');
    await tester.tap(find.text('Save Changes'));
    await tester.pump();

    expect(find.text('Full name is required'), findsOneWidget);
  });

  testWidgets('WalletInfoScreen displays Suzhi ID, shortened wallet address, Sui Testnet, and balance',
      (WidgetTester tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          suzhiIdProvider.overrideWith((ref) async => 'user614392@suzhi'),
          profileProvider.overrideWith(
            (ref) async => UserProfile(
              name: 'Main',
              suzhiId: 'user614392@suzhi',
              photoUrl: '',
              unreadNotifications: 0,
              walletAddress: '0x84ab235e9c5e9d52c97da09f6608ac4d5f1a0cb08401c2dd000972ca101f9072',
            ),
          ),
          balanceProvider.overrideWith((ref) async => '0'),
        ],
        child: const MaterialApp(home: WalletInfoScreen()),
      ),
    );

    await tester.pumpAndSettle();

    expect(find.text('Main'), findsOneWidget);
    expect(find.text('user614392@suzhi'), findsOneWidget);
    expect(find.text('0x84ab...9072'), findsOneWidget);
    expect(find.text('Sui Testnet'), findsOneWidget);
    expect(find.text('SUZHI Token (9 decimals)'), findsOneWidget);
    expect(find.text('0 SUZHI'), findsOneWidget);
  });

  testWidgets('WalletInfoScreen hides wallet and balance on identity mismatch',
      (WidgetTester tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          suzhiIdProvider.overrideWith((ref) async => 'user451467@suzhi'),
          profileProvider.overrideWith(
            (ref) async => UserProfile(
              name: 'New User',
              suzhiId: 'user614392@suzhi',
              photoUrl: '',
              unreadNotifications: 0,
              walletAddress: '0x84ab235e9c5e9d52c97da09f6608ac4d5f1a0cb08401c2dd000972ca101f9072',
            ),
          ),
          balanceProvider.overrideWith((ref) async => '0'),
        ],
        child: const MaterialApp(home: WalletInfoScreen()),
      ),
    );

    await tester.pumpAndSettle();

    expect(find.text('Identity mismatch — please sign in again.'), findsOneWidget);
    expect(find.text('0x84ab...9072'), findsNothing);
  });
}
