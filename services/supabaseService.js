// backend/services/supabaseService.js

import { createClient } from '@supabase/supabase-js';
import dotenv from "dotenv";

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY; 

if (!supabaseUrl || !supabaseKey) {
    console.error("Supabase environment variables not set.");
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: { autoRefreshToken: false, persistSession: false }
});

/**
 * Basic subscription check logic.
 */
export const isSubscriptionActive = (user) => {
    // 1. Check if user exists and status is 'active'
    if (!user || user.subscription_status !== 'active') {
        return false;
    }
    
    // 2. Check for expiration
    if (user.expires_at) {
        // Ensure the expiration date is in the future
        return new Date(user.expires_at) > new Date();
    }
    
    // If status is active, but there's no expiration date, assume active (e.g., lifetime plan)
    return true; 
}

export default supabase;