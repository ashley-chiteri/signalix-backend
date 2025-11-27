// backend/controllers/subscriptionController.js

import supabase, { isSubscriptionActive } from '../services/supabaseService.js';

/**
 * [GET] /api/subscription/status/:telegramId - Check subscription status.
 */
export const checkSubscriptionStatus = async (req, res) => {
    const telegramId = req.params.telegramId;

    if (!telegramId) {
        return res.status(400).json({ error: "telegramId is required." });
    }

    try {
        const { data: user } = await supabase
            .from('users')
            .select('plan, subscription_status, expires_at')
            .eq('telegram_id', telegramId)
            .single();

        if (!user) {
            return res.status(404).json({ error: "User not found." });
        }

        return res.status(200).json({
            is_active: isSubscriptionActive(user),
            plan: user.plan,
            status: user.subscription_status,
            expires_at: user.expires_at,
        });

    } catch (e) {
        return res.status(500).json({ error: "Internal server error." });
    }
};