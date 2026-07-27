
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.warn('⚠️ WARNING: Supabase credentials not found in environment.');
}

const supabase = createClient(supabaseUrl || 'http://localhost', supabaseKey || 'dummy');

module.exports = supabase;
