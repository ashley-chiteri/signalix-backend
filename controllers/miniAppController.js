// backend/controllers/miniAppController.js

import supabase from '../services/supabaseService.js';

/**
 * [POST] /api/miniapp/paper-trade - Endpoint 3: Save mock trade.
 * Requires subscription.
 */
export const savePaperTrade = async (req, res) => {
    // req.user is set by verifySubscription middleware
    const userId = req.user.id; 
    const { symbol, side, entry_price } = req.body;

    // --- MOCK LOGIC: In a real app, you would insert this into a paper_trades table. ---
    console.log(`User ${userId} recorded a trade: ${side} on ${symbol}`);

    return res.status(200).json({ 
        message: "Paper trade recorded successfully (MOCK).",
        details: { userId, symbol, side, entry_price }
    });
};

/**
 * [GET] /api/miniapp/referrals/info - Endpoint 4: Fetch referral info.
 * Requires subscription.
 */
export const getReferralInfo = async (req, res) => {
    const userId = req.user.id; 

    try {
        // Fetch referral earnings and program info
        const [
            { data: earnings }, 
            { data: program }
        ] = await Promise.all([
            supabase.from('referral_earnings').select('amount_earned, is_withdrawn').eq('referrer_id', userId),
            supabase.from('referral_programs').select('referral_code').eq('user_id', userId).single()
        ]);
        
        const totalEarned = earnings.reduce((sum, e) => sum + e.amount_earned, 0);
        const totalWithdrawn = earnings.filter(e => e.is_withdrawn).reduce((sum, e) => sum + e.amount_earned, 0);
        
        const referralCode = program?.referral_code || 'TMA_CODE';
        const referralLink = `${process.env.MINI_APP_URL}?ref=${referralCode}`; 

        return res.status(200).json({
            total_earned: totalEarned.toFixed(2),
            total_withdrawn: totalWithdrawn.toFixed(2),
            pending_withdrawal: (totalEarned - totalWithdrawn).toFixed(2),
            referral_link: referralLink,
        });

    } catch (e) {
        return res.status(500).json({ error: "Internal server error fetching referral info." });
    }
};

/**
 * [POST] /api/miniapp/referrals/withdraw - Placeholder for withdrawal request.
 * Requires subscription.
 */
export const createWithdrawalRequest = async (req, res) => {
    const userId = req.user.id;
    const { amount, payment_method } = req.body;

    // --- MOCK LOGIC: In a real app, you would insert a withdrawal request. ---
    console.log(`User ${userId} requested withdrawal of $${amount} via ${payment_method}`);

    // Placeholder: insert into withdrawal_requests table
    await supabase.from('withdrawal_requests').insert({
        user_id: userId,
        requested_amount: amount,
        payment_method: payment_method,
        status: 'pending'
    });

    return res.status(200).json({
        message: "Withdrawal request submitted for approval (MOCK).",
        status: "pending",
    });
};