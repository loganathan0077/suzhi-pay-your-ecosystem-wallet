const supabase = require('../database/supabaseClient');
const { generateSuzhiId } = require('../utils/generators');

class AuthService {
    
    async verifyOtpAndLogin(phone, otp) {
        // Mock OTP check
        if (otp !== '123456') {
            throw new Error('Invalid OTP');
        }

        // Check if user exists in Supabase
        const { data: existingUser, error: selectError } = await supabase
            .from('users')
            .select('*')
            .eq('phone_number', phone)
            .maybeSingle();

        if (selectError) {
            console.error('[AUTH SERVICE] Error fetching user:', selectError);
            throw new Error('Database Error');
        }

        let user = existingUser;

        // Auto-register if new
        if (!user) {
            const newSuzhiId = generateSuzhiId();
            const { data: newUser, error: insertError } = await supabase
                .from('users')
                .insert([{
                    suzhi_id: newSuzhiId,
                    phone_number: phone,
                    name: 'New User'
                }])
                .select()
                .single();
                
            if (insertError) {
                console.error('[AUTH SERVICE] Error creating user:', insertError);
                throw new Error('Failed to create user account');
            }
            
            // Generate default settings
            await supabase.from('user_settings').insert([{
                suzhi_id: newSuzhiId
            }]);

            user = newUser;
        }

        // In a real production app, generate real JWTs here using jsonwebtoken package
        return {
            suzhiId: user.suzhi_id,
            name: user.name,
            accessToken: 'mock_jwt_access_token',
            refreshToken: 'mock_jwt_refresh_token'
        };
    }

    async refreshToken(token) {
        if (token !== 'mock_jwt_refresh_token') {
            throw new Error('Refresh token invalid or expired');
        }
        return {
            accessToken: 'mock_jwt_access_token_renewed',
            refreshToken: 'mock_jwt_refresh_token_renewed'
        };
    }

}

module.exports = new AuthService();
