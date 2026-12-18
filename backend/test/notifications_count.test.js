const test = require("node:test");
const assert = require("node:assert/strict");

const userService = require("../src/services/user.service");
const notificationService = require("../src/services/notification.service");
const supabase = require("../src/database/supabaseClient");

test("userService.getProfile computes unreadNotifications from notificationService", async () => {
  const origFrom = supabase.from;
  const origGetNotifications = notificationService.getNotifications;

  supabase.from = () => ({
    select() {
      return {
        eq() {
          return {
            single: async () => ({
              data: {
                suzhi_id: "user614392@suzhi",
                name: "Main",
                wallet_address: "0x84ab",
                photo_url: null,
              },
              error: null,
            }),
          };
        },
      };
    },
  });

  try {
    notificationService.getNotifications = async () => [];
    const emptyRes = await userService.getProfile("user614392@suzhi");
    assert.equal(emptyRes.unreadNotifications, 0);

    notificationService.getNotifications = async () => [
      { id: "1", isRead: false },
      { id: "2", isRead: false },
      { id: "3", isRead: true },
    ];
    const mixedRes = await userService.getProfile("user614392@suzhi");
    assert.equal(mixedRes.unreadNotifications, 2);
  } finally {
    supabase.from = origFrom;
    notificationService.getNotifications = origGetNotifications;
  }
});
