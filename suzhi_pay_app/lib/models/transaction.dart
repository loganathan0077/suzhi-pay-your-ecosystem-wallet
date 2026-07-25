class Transaction {
  final String txnId;
  final String sender;
  final String receiver;
  final int amount;
  final String status;
  final String timestamp;

  Transaction({required this.txnId, required this.sender, required this.receiver, required this.amount, required this.status, required this.timestamp});
  
  factory Transaction.fromJson(Map<String, dynamic> json) {
    return Transaction(
      txnId: json['txnId'] ?? '',
      sender: json['sender'] ?? '',
      receiver: json['receiver'] ?? '',
      amount: json['amount'] ?? 0,
      status: json['status'] ?? 'UNKNOWN',
      timestamp: json['timestamp'] ?? '',
    );
  }
}\n