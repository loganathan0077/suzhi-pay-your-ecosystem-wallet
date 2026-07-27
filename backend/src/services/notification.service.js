
const supabase = require('../database/supabaseClient');

class NotificationService {
    async createNotification(suzhiId, type, title, message) {
        const id = 'NOTIF-' + Date.now();
        const { data, error } = await supabase.from('notifications').insert([{
            id,
            suzhi_id: suzhiId,
            type,
            title,
            message
        }]).select().single();
        
        if (error) {
            console.error('[NOTIF SERVICE] Failed to create notification:', error);
            // We don't throw here to avoid failing core transactions over a notification error
        }
        return data;
    }

    async getNotifications(suzhiId) {
        const { data, error } = await supabase
            .from('notifications')
            .select('*')
            .eq('suzhi_id', suzhiId)
            .order('created_at', { ascending: false });
            
        if (error) {
            throw new Error('Failed to fetch notifications');
        }
        
        return data.map(n => ({
            id: n.id,
            type: n.type,
            title: n.title,
            body: n.message,
            isRead: n.is_read,
            date: n.created_at
        }));
    }
}
module.exports = new NotificationService();
