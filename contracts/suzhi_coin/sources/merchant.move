module suzhi::merchant {
    use std::string::String;
    use sui::object::{Self, ID, UID};
    use sui::table::{Self, Table};
    use sui::transfer;
    use sui::tx_context::TxContext;
    use suzhi::admin::AdminCap;
    use suzhi::events;

    const EDuplicateMerchantOwner: u64 = 1;

    public struct MerchantRegistry has key {
        id: UID,
        merchant_count: u64,
        owners: Table<address, ID>,
    }

    public struct Merchant has key, store {
        id: UID,
        owner: address,
        name: String,
        category: String,
        status: u8,
    }

    fun init(ctx: &mut TxContext) {
        transfer::share_object(MerchantRegistry {
            id: object::new(ctx),
            merchant_count: 0,
            owners: table::new(ctx),
        });
    }

    public fun register_merchant(
        _admin_cap: &AdminCap,
        registry: &mut MerchantRegistry,
        owner: address,
        name: String,
        category: String,
        ctx: &mut TxContext
    ) {
        assert!(!table::contains(&registry.owners, owner), EDuplicateMerchantOwner);

        let id = object::new(ctx);
        let merchant_id = object::uid_to_inner(&id);
        table::add(&mut registry.owners, owner, merchant_id);
        registry.merchant_count = registry.merchant_count + 1;

        events::emit_merchant_registered(merchant_id, owner, name);
        transfer::transfer(
            Merchant { id, owner, name, category, status: 1 },
            owner
        );
    }

    public fun update_status(
        _admin_cap: &AdminCap,
        merchant: &mut Merchant,
        status: u8
    ) {
        merchant.status = status;
        events::emit_merchant_status_updated(object::id(merchant), status);
    }

    #[test_only]
    public fun init_for_testing(ctx: &mut TxContext) {
        init(ctx);
    }
}
