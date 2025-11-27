// backend/middleware/verifySubscription.js

import supabase, { isSubscriptionActive } from '../services/supabaseService.js';

/**
 * Middleware to protect Mini App endpoints.
 * NOTE: This uses an 'x-telegram-user-id' header for development/simplicity.
 * IN PRODUCTION, this MUST be replaced with a function that validates the Telegram
 * WebApp.initData hash to ensure the request is authentic.
 */
export const verifySubscription = async (req, res, next) => {
    // For development, we'll use a header to pass the ID from the Mini App.
    const telegramId = req.headers['x-telegram-user-id']; 

    if (!telegramId) {
        return res.status(401).json({ error: "Unauthorized. Missing Telegram User ID header.", is_active: false });
    }

    try {
        const { data: user } = await supabase
            .from('users')
            .select('*')
            .eq('telegram_id', telegramId)
            .single();

        if (!user) {
            return res.status(404).json({ error: "User not found. Please start the bot first.", is_active: false });
        }

        const active = isSubscriptionActive(user);

        if (!active) {
            return res.status(403).json({ 
                error: "Subscription inactive or expired.", 
                is_active: false,
            });
        }

        // Attach the user object to the request (so controllers know the user's Supabase UUID)
        req.user = user;
        next();

    } catch (e) {
        console.error("Subscription verification failed:", e.message);
        return res.status(500).json({ error: "Internal server error during subscription check.", is_active: false });
    }
};