
const supabase = require('../database/supabaseClient');
const { v4: uuidv4 } = require('uuid');

class AuditService {
    async logEvent({ userId, action, moduleName, description, requestId, ipAddress, userAgent, metadata }) {
        try {
            const auditData = {
                id: 'AUDIT-' + uuidv4(),
                suzhi_id: userId || null,
                action,
                metadata: {
                    module: moduleName,
                    description,
                    requestId,
                    userAgent,
                    ...metadata
                },
                ip_address: ipAddress || 'unknown'
            };

            // Fire and forget (don't await so we don't block the main thread)
            supabase.from('audit_logs').insert([auditData]).then(({ error }) => {
                if (error) console.error('[AUDIT ERROR]', error.message);
            });
            
        } catch (err) {
            console.error('[AUDIT CRITICAL ERROR] Failed to construct audit log:', err.message);
        }
    }
}
module.exports = new AuditService();
