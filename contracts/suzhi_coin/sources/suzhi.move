module suzhi::suzhi {
    use std::option;
    use sui::coin;
    use sui::transfer;
    use sui::tx_context::TxContext;
    use suzhi::treasury;

    public struct SUZHI has drop {}

    fun init(witness: SUZHI, ctx: &mut TxContext) {
        let (treasury_cap, metadata) = coin::create_currency(
            witness,
            9,
            b"SUZHI",
            b"Suzhi",
            b"Suzhi Ecosystem Token",
            option::none(),
            ctx
        );
        transfer::public_freeze_object(metadata);
        treasury::create_and_share_treasury_internal(treasury_cap, ctx);
    }
}
