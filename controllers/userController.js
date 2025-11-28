// backend/controllers/userController.js

import supabase, { isSubscriptionActive } from '../services/supabaseService.js';

/**
 * [POST] /api/user/init - Used by the Telegram Bot on /start.
 * Creates or updates (upserts) the user and returns status.
 */
export const initializeUser = async (req, res) => {
    const { telegram_id, username, first_name, last_name } = req.body;

    if (!telegram_id) {
        return res.status(400).json({ error: "telegram_id is required." });
    }

    try {
        // Upsert user data based on telegram_id
        const { data, error } = await supabase
            .from('users')
            .upsert({
                telegram_id: String(telegram_id),
                username: username || null,
                first_name: first_name || null,
                last_name: last_name || null,
                // Do not update plan/status/expires_at on upsert, keep existing values
            }, {
                onConflict: 'telegram_id'
            })
            .select('*')
            .single();

        if (error || !data) {
            return res.status(500).json({ error: "Could not initialize user." });
        }

        return res.status(200).json({
            message: "User initialized/updated.",
            is_active: isSubscriptionActive(data),
            plan: data.plan,
            subscription_status: data.subscription_status,
            expires_at: data.expires_at,
        });

    } catch (e) {
        return res.status(500).json({ error: "Internal server error." });
    }
};

/**
 * [GET] /api/user/:telegramId - Mini App profile fetch.
 */
export const getUserProfile = async (req, res) => {
    const telegramId = req.params.telegramId; 

    try {
        const { data: user } = await supabase
            .from('users')
            .select('id, username, first_name, last_name, photo_url, email, plan, subscription_status, created_at')
            .eq('telegram_id', telegramId)
            .single();

        if (!user) {
            return res.status(404).json({ error: "User profile not found." });
        }
        console.log("Fetched user profile for Telegram ID:", telegramId, user);

        return res.status(200).json(user);
    } catch (e) {
        return res.status(500).json({ error: "Internal server error." });
    }
};