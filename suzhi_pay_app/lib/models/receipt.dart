class DigitalReceipt {
  final String receiptId;
  final String transactionId;
  final String intentId;
  final String senderName;
  final String receiverName;
  final int amount;
  final String status;
  final String timestamp;

  DigitalReceipt.fromJson(Map<String, dynamic> json)
      : receiptId = json['receiptId'] ?? '',
        transactionId = json['transactionId'] ?? '',
        intentId = json['intentId'] ?? '',
        senderName = json['sender']['name'] ?? '',
        receiverName = json['receiver']['name'] ?? '',
        amount = json['amount'] ?? 0,
        status = json['status'] ?? '',
        timestamp = json['timestamp'] ?? '';
}\n