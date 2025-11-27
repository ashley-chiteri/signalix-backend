// backend/routes/api.js

import express from 'express';
import { initializeUser, getUserProfile } from '../controllers/userController.js';
import { checkSubscriptionStatus } from '../controllers/subscriptionController.js';
import { savePaperTrade, getReferralInfo, createWithdrawalRequest } from '../controllers/miniAppController.js';
import { verifySubscription } from '../middleware/verifySubscription.js';

const router = express.Router();

// --- USER/BOT COMMUNICATION ---
router.post('/user/init', initializeUser);
router.get('/subscription/status/:telegramId', checkSubscriptionStatus); 
router.get('/user/:telegramId', getUserProfile);

// --- MINI APP PROTECTED ROUTES (MUST use InitData validation in production) ---

// Apply subscription middleware to all Mini App features
router.use('/miniapp', verifySubscription);

router.post('/miniapp/paper-trade', savePaperTrade); 
router.get('/miniapp/referrals/info', getReferralInfo);
router.post('/miniapp/referrals/withdraw', createWithdrawalRequest);

export default router;