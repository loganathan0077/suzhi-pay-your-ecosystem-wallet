const supabase = require("../database/supabaseClient");
const { generateSuzhiId } = require("../utils/generators");
const jwt = require("jsonwebtoken");
const env = require("../config/env");
const { Ed25519Keypair } = require("@mysten/sui/keypairs/ed25519");
const cryptoUtils = require("../utils/crypto");

class AuthService {
  async verifyOtpAndLogin(phone, otp) {
    // Mock OTP check
    if (otp !== "123456") {
      throw new Error("Invalid OTP");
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
          },
        ])
        .select()
        .single();

      if (insertError) {
        console.error("[AUTH SERVICE] Error creating user:", insertError);
        throw new Error("Failed to create user account");
      }

      // Generate default settings
      await supabase.from("user_settings").insert([
        {
          suzhi_id: newSuzhiId,
        },
      ]);

      user = newUser;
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
