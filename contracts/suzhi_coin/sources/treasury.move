module suzhi::treasury {
    use sui::coin::{Self, Coin, TreasuryCap};
    use sui::object::{Self, UID};
    use sui::transfer;
    use sui::tx_context::{Self, TxContext};
    use suzhi::admin::AdminCap;
    use suzhi::events;

    const EMintingPaused: u64 = 1;

    /// Shared Treasury wrapping TreasuryCap<T>.
    /// Generic over `T` to avoid a dependency cycle with `suzhi::suzhi`.
    /// No public function exposes or extracts `cap`.
    public struct Treasury<phantom T> has key {
        id: UID,
        cap: TreasuryCap<T>,
        minting_paused: bool,
    }

    /// Package-internal initializer called atomically by `suzhi::init`.
    public(package) fun create_and_share_treasury_internal<T>(
        cap: TreasuryCap<T>,
        ctx: &mut TxContext
    ) {
        let treasury = Treasury<T> {
            id: object::new(ctx),
            cap,
            minting_paused: false,
        };
        transfer::share_object(treasury);
    }

    /// Only AdminCap holder can mint when minting is not paused.
    /// Note: Unlimited minting on Testnet; Mainnet requires a fixed MAX_SUPPLY decision.
    public fun mint<T>(
        _admin_cap: &AdminCap,
        treasury: &mut Treasury<T>,
        amount: u64,
        recipient: address,
        ctx: &mut TxContext
    ) {
        assert!(!treasury.minting_paused, EMintingPaused);
        coin::mint_and_transfer(&mut treasury.cap, amount, recipient, ctx);
        events::emit_mint(amount, recipient);
    }

    public fun pause_minting<T>(_admin_cap: &AdminCap, treasury: &mut Treasury<T>) {
        treasury.minting_paused = true;
    }

    public fun resume_minting<T>(_admin_cap: &AdminCap, treasury: &mut Treasury<T>) {
        treasury.minting_paused = false;
    }

    /// Any holder can burn their own coins.
    public fun burn<T>(treasury: &mut Treasury<T>, coin: Coin<T>, ctx: &TxContext) {
        let amount = coin::value(&coin);
        coin::burn(&mut treasury.cap, coin);
        events::emit_burn(amount, tx_context::sender(ctx));
    }
}
