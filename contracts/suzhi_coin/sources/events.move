module suzhi::events {
    use std::string::String;
    use sui::event;
    use sui::object::ID;

    public struct MintEvent has copy, drop {
        amount: u64,
        recipient: address,
    }

    public struct BurnEvent has copy, drop {
        amount: u64,
        sender: address,
    }

    public struct MerchantRegisteredEvent has copy, drop {
        merchant_id: ID,
        owner: address,
        name: String,
    }

    public struct MerchantStatusUpdatedEvent has copy, drop {
        merchant_id: ID,
        status: u8,
    }

    public(package) fun emit_mint(amount: u64, recipient: address) {
        event::emit(MintEvent { amount, recipient });
    }

    public(package) fun emit_burn(amount: u64, sender: address) {
        event::emit(BurnEvent { amount, sender });
    }

    public(package) fun emit_merchant_registered(merchant_id: ID, owner: address, name: String) {
        event::emit(MerchantRegisteredEvent { merchant_id, owner, name });
    }

    public(package) fun emit_merchant_status_updated(merchant_id: ID, status: u8) {
        event::emit(MerchantStatusUpdatedEvent { merchant_id, status });
    }
}
