const supabase = require("../database/supabaseClient");
const { generateSuzhiId } = require("../utils/generators");
const jwt = require("jsonwebtoken");
const env = require("../config/env");
const { Ed25519Keypair } = require("@mysten/sui/keypairs/ed25519");
const cryptoUtils = require("../utils/crypto");

class AuthService {
  async verifyOtpAndLogin(phone, otp) {
    const isDevOtpAllowed =
      process.env.NODE_ENV !== "production" &&
      process.env.DEV_LOGIN_ENABLED === "true";

    if (!isDevOtpAllowed || otp !== "123456") {
      throw new Error("Invalid or disabled OTP");
    }

    // Check if user exists in Supabase
    const { data: existingUser, error: selectError } = await supabase
      .from("users")
      .select("*")
      .eq("phone_number", phone)
      .maybeSingle();

    if (selectError) {
      console.error("[AUTH SERVICE] Error fetching user:", selectError);
      throw new Error("Database Error");
    }

    let user = existingUser;

    // Auto-register if new
    if (!user) {
      const newSuzhiId = generateSuzhiId();

      // Auto-generate Sui Wallet for new user
      const keypair = new Ed25519Keypair();
      const walletAddress = keypair.getPublicKey().toSuiAddress();
      const encryptedPrivateKey = cryptoUtils.encrypt(keypair.getSecretKey());

      const { data: newUser, error: insertError } = await supabase
        .from("users")
        .insert([
          {
            suzhi_id: newSuzhiId,
            phone_number: phone,
            name: "New User",
            wallet_address: walletAddress,
            encrypted_private_key: encryptedPrivateKey,
            wallet_status: "active",
          },
        ])
        .select()
        .single();

      if (insertError) {
        if (insertError.code === "23505") {
          const { data: racedUser, error: raceFetchError } = await supabase
            .from("users")
            .select("*")
            .eq("phone_number", phone)
            .maybeSingle();
          if (raceFetchError || !racedUser) {
            throw new Error("Failed to resolve concurrent registration");
          }
          user = racedUser;
        } else {
          console.error("[AUTH SERVICE] Error creating user:", insertError);
          throw new Error("Failed to create user account");
        }
      } else {
        // Generate default settings
        await supabase.from("user_settings").insert([
          {
            suzhi_id: newSuzhiId,
          },
        ]);

        user = newUser;
      }
    } else if (user.wallet_address && !user.encrypted_private_key) {
      await supabase
        .from("users")
        .update({ wallet_status: "reconciliation_required" })
        .eq("suzhi_id", user.suzhi_id);
      throw new Error("Wallet reconciliation required");
    } else if (!user.wallet_address && !user.encrypted_private_key) {
      // Recover existing user missing a custodial wallet without overwriting any existing wallet
      const keypair = new Ed25519Keypair();
      const walletAddress = keypair.getPublicKey().toSuiAddress();
      const encryptedPrivateKey = cryptoUtils.encrypt(keypair.getSecretKey());

      const { data: recoveredUser, error: recoverError } = await supabase
        .from("users")
        .update({
          wallet_address: walletAddress,
          encrypted_private_key: encryptedPrivateKey,
          wallet_status: "active",
        })
        .eq("suzhi_id", user.suzhi_id)
        .is("wallet_address", null)
        .select()
        .single();

      if (!recoverError && recoveredUser) {
        user = recoveredUser;
      } else {
        const { data: latestUser } = await supabase
          .from("users")
          .select("*")
          .eq("suzhi_id", user.suzhi_id)
          .maybeSingle();
        if (latestUser && latestUser.wallet_address) {
          user = latestUser;
        }
      }
    }

    const payload = {
      suzhiId: user.suzhi_id,
      phone: user.phone_number,
    };

    const accessToken = jwt.sign(payload, env.JWT_SECRET, { expiresIn: "1d" });
    const refreshToken = jwt.sign(payload, env.JWT_REFRESH_SECRET, { expiresIn: "7d" });

    return {
      suzhiId: user.suzhi_id,
      name: user.name,
      accessToken,
      refreshToken,
    };
  }

  async loginWithFirebase(firebaseUser) {
    const { uid, phoneNumber, signInProvider } = firebaseUser || {};
    if (!uid) {
      throw new Error("Invalid Firebase identity");
    }

    // 1. Try lookup by firebase_uid or google_uid first
    let { data: user, error: uidErr } = await supabase
      .from("users")
      .select("*")
      .or(`firebase_uid.eq.${uid},google_uid.eq.${uid}`)
      .maybeSingle();

    if (uidErr) throw new Error("Database Error");

    // 2. If not linked yet, require verified phoneNumber (never auto-link by email alone)
    if (!user) {
      if (!phoneNumber) {
        const err = new Error("Phone verification required before account creation");
        err.statusCode = 403;
        throw err;
      }

      const { data: phoneUser, error: phoneErr } = await supabase
        .from("users")
        .select("*")
        .eq("phone_number", phoneNumber)
        .maybeSingle();
      if (phoneErr) throw new Error("Database Error");

      if (phoneUser) {
        user = phoneUser;
      } else {
        const newSuzhiId = generateSuzhiId();
        const keypair = new Ed25519Keypair();
        const walletAddress = keypair.getPublicKey().toSuiAddress();
        const encryptedPrivateKey = cryptoUtils.encrypt(keypair.getSecretKey());

        const { data: newUser, error: insertError } = await supabase
          .from("users")
          .insert([
            {
              suzhi_id: newSuzhiId,
              phone_number: phoneNumber,
              name: "New User",
              wallet_address: walletAddress,
              encrypted_private_key: encryptedPrivateKey,
              wallet_status: "active",
              firebase_uid: signInProvider === "google.com" ? null : uid,
              google_uid: signInProvider === "google.com" ? uid : null,
            },
          ])
          .select()
          .single();

        if (insertError) {
          if (insertError.code === "23505") {
            const { data: raced } = await supabase
              .from("users")
              .select("*")
              .eq("phone_number", phoneNumber)
              .maybeSingle();
            if (!raced) throw new Error("Failed to resolve concurrent registration");
            user = raced;
          } else {
            throw new Error("Failed to create user account");
          }
        } else {
          await supabase.from("user_settings").insert([{ suzhi_id: newSuzhiId }]);
          user = newUser;
        }
      }
    }

    const payload = { suzhiId: user.suzhi_id, phone: user.phone_number };
    const accessToken = jwt.sign(payload, env.JWT_SECRET, { expiresIn: "1d" });
    const refreshToken = jwt.sign(payload, env.JWT_REFRESH_SECRET, { expiresIn: "7d" });

    return {
      accessToken,
      refreshToken,
      suzhiId: user.suzhi_id,
      name: user.name,
      walletStatus: user.wallet_status || "active",
    };
  }

  async linkGoogleAccount(suzhiId, firebaseUser) {
    const { uid } = firebaseUser || {};
    if (!uid) throw new Error("Invalid Google identity");

    const { data: existingLink } = await supabase
      .from("users")
      .select("suzhi_id")
      .eq("google_uid", uid)
      .maybeSingle();

    if (existingLink && existingLink.suzhi_id !== suzhiId) {
      const err = new Error("Google account is already linked to another Suzhi account");
      err.statusCode = 409;
      throw err;
    }

    const { data: updated, error } = await supabase
      .from("users")
      .update({ google_uid: uid })
      .eq("suzhi_id", suzhiId)
      .select("suzhi_id, name, wallet_status")
      .single();

    if (error || !updated) throw new Error("User not found");
    return updated;
  }

  async refreshToken(token) {
    try {
      const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET);
      const payload = {
        suzhiId: decoded.suzhiId,
        phone: decoded.phone,
      };

      const accessToken = jwt.sign(payload, env.JWT_SECRET, { expiresIn: "1d" });
      const refreshToken = jwt.sign(payload, env.JWT_REFRESH_SECRET, { expiresIn: "7d" });

      return {
        accessToken,
        refreshToken,
      };
    } catch (error) {
      throw new Error("Refresh token invalid or expired");
    }
  }
}

module.exports = new AuthService();
