import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:suzhi_pay_app/features/home/home_screen.dart';
import 'package:suzhi_pay_app/features/home/providers/home_providers.dart';
import 'package:suzhi_pay_app/models/transaction.dart';
import 'package:suzhi_pay_app/models/user_profile.dart';

void main() {
  test('formatSuzhiBalance formats 9-decimal token precision cleanly', () {
    expect(formatSuzhiBalance('100.000000000'), '100');
    expect(formatSuzhiBalance('12.345000000'), '12.345');
    expect(formatSuzhiBalance('0.000000001'), '0.000000001');
    expect(formatSuzhiBalance('0'), '0');
  });

  testWidgets('HomeScreen shows TESTNET • OFFLINE and Retry on balance error',
      (WidgetTester tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          suzhiIdProvider.overrideWith((ref) async => 'suzhi_me'),
          balanceProvider.overrideWith((ref) async => throw Exception('offline')),
          profileProvider.overrideWith((ref) async => throw Exception('offline')),
          historyProvider.overrideWith((ref) async => []),
        ],
        child: MaterialApp(home: HomeScreen(onSeeAllHistory: () {})),
      ),
    );

    await tester.pumpAndSettle();

    expect(find.text('TESTNET • OFFLINE'), findsOneWidget);
    expect(find.text('Unavailable'), findsOneWidget);
    expect(find.text('Retry'), findsOneWidget);
  });

  testWidgets('HomeScreen shows Sign Out on 403 session mismatch without stale balance',
      (WidgetTester tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          suzhiIdProvider.overrideWith((ref) async => 'user614392@suzhi'),
          balanceProvider.overrideWith((ref) async => throw Exception('HTTP 403')),
          profileProvider.overrideWith((ref) async => throw Exception('HTTP 403')),
          historyProvider.overrideWith((ref) async => []),
        ],
        child: MaterialApp(home: HomeScreen(onSeeAllHistory: () {})),
      ),
    );

    await tester.pumpAndSettle();

    expect(find.text('Session mismatch — please sign in again'), findsOneWidget);
    expect(find.text('Sign Out'), findsOneWidget);
    expect(find.text('1000'), findsNothing);
  });

  testWidgets('HomeScreen displays live balance, timestamp, and recent transactions',
      (WidgetTester tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          suzhiIdProvider.overrideWith((ref) async => 'suzhi_me'),
          balanceProvider.overrideWith((ref) async => formatSuzhiBalance('250.500000000')),
          balanceUpdatedAtProvider.overrideWith((ref) => DateTime(2026, 12, 17, 16, 25)),
          profileProvider.overrideWith(
            (ref) async => UserProfile(
              name: 'Aarav',
              suzhiId: 'suzhi_me',
              photoUrl: '',
              unreadNotifications: 0,
            ),
          ),
          historyProvider.overrideWith(
            (ref) async => [
              Transaction(
                txnId: 'tx_1',
                sender: 'suzhi_me',
                receiver: 'suzhi_cafe',
                amount: 50,
                status: 'SUCCESS',
                timestamp: '2026-12-17T16:00:00Z',
              ),
            ],
          ),
        ],
        child: MaterialApp(home: HomeScreen(onSeeAllHistory: () {})),
      ),
    );

    await tester.pumpAndSettle();

    expect(find.text('TESTNET • LIVE'), findsOneWidget);
    expect(find.text('250.5'), findsOneWidget);
    expect(find.text('Updated 16:25'), findsOneWidget);
    expect(find.text('suzhi_me'), findsOneWidget);
    expect(find.byIcon(Icons.refresh), findsOneWidget);
    expect(find.text('suzhi_cafe'), findsOneWidget);
  });
}
