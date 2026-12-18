const supabase = require("../database/supabaseClient");
const notificationService = require("./notification.service");

class UserService {
  async getProfile(suzhiId) {
    const { data: user, error } = await supabase
      .from("users")
      .select("*")
      .eq("suzhi_id", suzhiId)
      .single();

    if (error || !user) throw new Error("User not found");

    const notifications = await notificationService.getNotifications(suzhiId);
    const unreadNotifications = Array.isArray(notifications)
      ? notifications.filter((n) => !n.isRead && !n.read).length
      : 0;

    return {
      name: user.name,
      suzhiId: user.suzhi_id,
      walletAddress: user.wallet_address,
      status: "Verified", // Placeholder for verification status
      photoUrl:
        user.photo_url ||
        `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=1E3A8A&color=fff`,
      unreadNotifications,
    };
  }

  async updateProfile(suzhiId, name) {
    const { data: user, error } = await supabase
      .from("users")
      .update({ name })
      .eq("suzhi_id", suzhiId)
      .select()
      .single();

    if (error || !user) throw new Error("User not found");

    return {
      name: user.name,
      suzhiId: user.suzhi_id,
      status: "Verified",
      photoUrl:
        user.photo_url ||
        `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=1E3A8A&color=fff`,
      unreadNotifications: 2,
    };
  }

  async getSettings(suzhiId) {
    const { data: user, error: userError } = await supabase
      .from("users")
      .select("phone_number, created_at")
      .eq("suzhi_id", suzhiId)
      .single();
    if (userError || !user) throw new Error("User not found");

    const { data: settings, error: settingsError } = await supabase
      .from("user_settings")
      .select("*")
      .eq("suzhi_id", suzhiId)
      .single();
    if (settingsError) throw new Error("Settings not found");

    return {
      phone: user.phone_number,
      email: "loganathan@example.com", // Mock
      memberSince: user.created_at,
      isVerified: true,
      preferences: { theme: settings.theme, hideBalance: settings.hide_balance, autoLock: true },
      security: { biometricsEnabled: settings.biometrics_enabled, activeSessions: 1 },
    };
  }

  async updatePreferences(suzhiId, preferences) {
    const updateData = {};
    if (preferences.theme !== undefined) updateData.theme = preferences.theme;
    if (preferences.hideBalance !== undefined) updateData.hide_balance = preferences.hideBalance;

    const { data, error } = await supabase
      .from("user_settings")
      .update(updateData)
      .eq("suzhi_id", suzhiId)
      .select()
      .single();

    if (error) throw new Error("Failed to update preferences");
    return { theme: data.theme, hideBalance: data.hide_balance, autoLock: true };
  }

  async updateSecurity(suzhiId, security) {
    const updateData = {};
    if (security.biometricsEnabled !== undefined)
      updateData.biometrics_enabled = security.biometricsEnabled;

    const { data, error } = await supabase
      .from("user_settings")
      .update(updateData)
      .eq("suzhi_id", suzhiId)
      .select()
      .single();

    if (error) throw new Error("Failed to update security settings");
    return { biometricsEnabled: data.biometrics_enabled, activeSessions: 1 };
  }
}
module.exports = new UserService();
