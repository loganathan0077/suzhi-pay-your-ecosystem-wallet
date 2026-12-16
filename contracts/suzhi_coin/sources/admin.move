module suzhi::admin {
    use sui::object::{Self, UID};
    use sui::transfer;
    use sui::tx_context::{Self, TxContext};

    /// Root capability held by the publisher/owner.
    public struct OwnerCap has key, store {
        id: UID,
    }

    /// Operational capability for minting, pausing, and merchant management.
    public struct AdminCap has key, store {
        id: UID,
    }

    fun init(ctx: &mut TxContext) {
        transfer::transfer(OwnerCap { id: object::new(ctx) }, tx_context::sender(ctx));
    }

    /// Only OwnerCap holder can mint and grant a new AdminCap.
    public fun create_admin(_owner_cap: &OwnerCap, recipient: address, ctx: &mut TxContext) {
        transfer::transfer(AdminCap { id: object::new(ctx) }, recipient);
    }

    /// Revoke/burn an AdminCap when no longer needed.
    public fun revoke_admin(_owner_cap: &OwnerCap, admin_cap: AdminCap) {
        let AdminCap { id } = admin_cap;
        object::delete(id);
    }

    #[test_only]
    public fun create_owner_cap_for_testing(ctx: &mut TxContext): OwnerCap {
        OwnerCap { id: object::new(ctx) }
    }
}
