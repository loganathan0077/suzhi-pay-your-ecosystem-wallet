#[test_only]
module suzhi::suzhi_tests {
    use std::string;
    use sui::coin::{Self, Coin};
    use sui::test_scenario::{Self as ts};
    use suzhi::admin::{Self, AdminCap, OwnerCap};
    use suzhi::merchant::{Self, Merchant, MerchantRegistry};
    use suzhi::suzhi::SUZHI;
    use suzhi::treasury::{Self, Treasury};

    const OWNER: address = @0xA;
    const ADMIN: address = @0xB;
    const USER: address = @0xC;

    #[test]
    fun test_mint_pause_resume_and_burn() {
        let mut scenario = ts::begin(OWNER);
        {
            let cap = coin::create_treasury_cap_for_testing<SUZHI>(ts::ctx(&mut scenario));
            let owner_cap = admin::create_owner_cap_for_testing(ts::ctx(&mut scenario));
            treasury::create_and_share_treasury_internal(cap, ts::ctx(&mut scenario));
            admin::create_admin(&owner_cap, ADMIN, ts::ctx(&mut scenario));
            transfer::public_transfer(owner_cap, OWNER);
        };

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut tr = ts::take_shared<Treasury<SUZHI>>(&scenario);
            treasury::mint(&admin_cap, &mut tr, 1000, USER, ts::ctx(&mut scenario));
            treasury::pause_minting(&admin_cap, &mut tr);
            treasury::resume_minting(&admin_cap, &mut tr);
            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(tr);
        };

        ts::next_tx(&mut scenario, USER);
        {
            let c = ts::take_from_sender<Coin<SUZHI>>(&scenario);
            assert!(coin::value(&c) == 1000, 0);
            let mut tr = ts::take_shared<Treasury<SUZHI>>(&scenario);
            treasury::burn(&mut tr, c, ts::ctx(&mut scenario));
            ts::return_shared(tr);
        };

        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = 1, location = suzhi::treasury)]
    fun test_mint_fails_when_paused() {
        let mut scenario = ts::begin(OWNER);
        {
            let cap = coin::create_treasury_cap_for_testing<SUZHI>(ts::ctx(&mut scenario));
            let owner_cap = admin::create_owner_cap_for_testing(ts::ctx(&mut scenario));
            treasury::create_and_share_treasury_internal(cap, ts::ctx(&mut scenario));
            admin::create_admin(&owner_cap, ADMIN, ts::ctx(&mut scenario));
            transfer::public_transfer(owner_cap, OWNER);
        };

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut tr = ts::take_shared<Treasury<SUZHI>>(&scenario);
            treasury::pause_minting(&admin_cap, &mut tr);
            treasury::mint(&admin_cap, &mut tr, 500, USER, ts::ctx(&mut scenario));
            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(tr);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_merchant_registration_and_status_update() {
        let mut scenario = ts::begin(OWNER);
        {
            merchant::init_for_testing(ts::ctx(&mut scenario));
            let owner_cap = admin::create_owner_cap_for_testing(ts::ctx(&mut scenario));
            admin::create_admin(&owner_cap, ADMIN, ts::ctx(&mut scenario));
            transfer::public_transfer(owner_cap, OWNER);
        };

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut reg = ts::take_shared<MerchantRegistry>(&scenario);
            merchant::register_merchant(
                &admin_cap,
                &mut reg,
                USER,
                string::utf8(b"Test Shop"),
                string::utf8(b"Retail"),
                ts::ctx(&mut scenario)
            );
            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(reg);
        };

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut m = ts::take_from_address<Merchant>(&scenario, USER);
            merchant::update_status(&admin_cap, &mut m, 2);
            ts::return_to_sender(&scenario, admin_cap);
            ts::return_to_address(USER, m);
        };

        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = 1, location = suzhi::merchant)]
    fun test_duplicate_merchant_owner_rejected() {
        let mut scenario = ts::begin(OWNER);
        {
            merchant::init_for_testing(ts::ctx(&mut scenario));
            let owner_cap = admin::create_owner_cap_for_testing(ts::ctx(&mut scenario));
            admin::create_admin(&owner_cap, ADMIN, ts::ctx(&mut scenario));
            transfer::public_transfer(owner_cap, OWNER);
        };

        ts::next_tx(&mut scenario, ADMIN);
        {
            let admin_cap = ts::take_from_sender<AdminCap>(&scenario);
            let mut reg = ts::take_shared<MerchantRegistry>(&scenario);
            merchant::register_merchant(
                &admin_cap,
                &mut reg,
                USER,
                string::utf8(b"Shop 1"),
                string::utf8(b"Retail"),
                ts::ctx(&mut scenario)
            );
            merchant::register_merchant(
                &admin_cap,
                &mut reg,
                USER,
                string::utf8(b"Shop 2"),
                string::utf8(b"Food"),
                ts::ctx(&mut scenario)
            );
            ts::return_to_sender(&scenario, admin_cap);
            ts::return_shared(reg);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_create_and_revoke_admin() {
        let mut scenario = ts::begin(OWNER);
        {
            let owner_cap = admin::create_owner_cap_for_testing(ts::ctx(&mut scenario));
            admin::create_admin(&owner_cap, ADMIN, ts::ctx(&mut scenario));
            transfer::public_transfer(owner_cap, OWNER);
        };

        ts::next_tx(&mut scenario, OWNER);
        {
            let owner_cap = ts::take_from_sender<OwnerCap>(&scenario);
            let admin_cap = ts::take_from_address<AdminCap>(&scenario, ADMIN);
            admin::revoke_admin(&owner_cap, admin_cap);
            ts::return_to_sender(&scenario, owner_cap);
        };

        ts::end(scenario);
    }
}
