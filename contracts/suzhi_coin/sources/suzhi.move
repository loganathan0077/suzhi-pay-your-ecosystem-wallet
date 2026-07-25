module suzhi::suzhi {
    use std::option;
    use sui::coin::{Self, TreasuryCap};
    use sui::transfer;
    use sui::tx_context::{Self, TxContext};

    /// The type identifier of coin. The coin will have a type
    /// tag of kind: `Coin<package_object::suzhi::SUZHI>`
    /// Make sure that the name of the type matches the module's name.
    public struct SUZHI has drop {}

    /// Module initializer is called once on module publish.
    /// A treasury cap is sent to the publisher, who then controls minting and burning
    fun init(witness: SUZHI, ctx: &mut TxContext) {
        let (treasury, metadata) = coin::create_currency(
            witness, 
            9, // Decimals
            b"SUZHI", // Symbol
            b"Suzhi", // Name
            b"Suzhi Ecosystem Token", // Description
            option::none(), // Icon url
            ctx
        );
        
        // Freeze the metadata object so it cannot be altered
        transfer::public_freeze_object(metadata);
        
        // Transfer the treasury capability to the deployer
        transfer::public_transfer(treasury, tx_context::sender(ctx));
    }

    /// Manager can mint new coins
    public fun mint(
        treasury_cap: &mut TreasuryCap<SUZHI>, 
        amount: u64, 
        recipient: address, 
        ctx: &mut TxContext
    ) {
        coin::mint_and_transfer(treasury_cap, amount, recipient, ctx);
    }

    /// Manager can burn coins
    public fun burn(treasury_cap: &mut TreasuryCap<SUZHI>, coin: coin::Coin<SUZHI>) {
        coin::burn(treasury_cap, coin);
    }
}
