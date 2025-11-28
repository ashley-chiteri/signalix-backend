// backend/bot.js

import { Telegraf, Markup } from 'telegraf';
import axios from 'axios';
// Removed: import 'dotenv/config'; (handled by server.js)

// --- Configuration ---
const BOT_TOKEN = process.env.BOT_TOKEN;
const API_BASE_URL = process.env.API_BASE_URL; 
const MINI_APP_URL = process.env.MINI_APP_URL; 

const bot = new Telegraf(BOT_TOKEN);

// --- UTILITIES (Content is unchanged) ---

/**
 * Creates the main menu inline keyboard.
 */
const createMainMenu = () => {
    return Markup.inlineKeyboard([
        [
            Markup.button.callback('🤝 Referrals', 'menu_referrals'),
            Markup.button.callback('🤖 Bots Status', 'menu_bots'),
        ],
        [
            // Opens the Mini App on the /paper-trading route
            Markup.button.webApp('📈 Paper Trading (Mini App)', `${MINI_APP_URL}/paper-trading`),
        ],
        [
            Markup.button.callback('💳 Subscription', 'menu_subscription'),
            Markup.button.callback('👤 Profile', 'menu_profile'),
        ],
    ]);
};

/**
 * Registers/Updates the user in the backend (Supabase) and fetches subscription status.
 */
const verifyUserAndCheckSubscription = async (telegramUser) => {
    try {
        const payload = {
            telegram_id: String(telegramUser.id),
            username: telegramUser.username,
            first_name: telegramUser.first_name,
            last_name: telegramUser.last_name,
        };
        
        // Calls the /api/user/init endpoint
        const response = await axios.post(`${API_BASE_URL}/user/init`, payload); // Note: API_BASE_URL is now full path to avoid issues
        const { is_active, plan, expires_at } = response.data;
        
        return { is_active, plan, expires_at };

    } catch (error) {
        // Log the error but return inactive status
        console.error("Error verifying user or checking subscription:", error.message);
        return { is_active: false, plan: 'free', expires_at: null };
    }
};

// --- SUBSCRIPTION MIDDLEWARE (Content is unchanged) ---

/**
 * Protected middleware: Blocks protected features if the subscription is inactive.
 */
const subscriptionGuard = async (ctx, next) => {
    const telegramUser = ctx.from;
    
    // Only run verification if the update is from a user
    if (!telegramUser) return next();

    const { is_active } = await verifyUserAndCheckSubscription(telegramUser);

    if (is_active) {
        return next();
    } else {
        const subscribeButton = Markup.inlineKeyboard([
            [Markup.button.url('🔒 Subscribe on Website', `${MINI_APP_URL}/subscription`)],
            [Markup.button.callback('🔄 Recheck Status', 'menu_subscription')],
        ]);
        
        const message = `**🛑 Access Denied**\n\nYour subscription is currently **inactive** or **expired**.\n\nOnly the \`/start\` command is available.`;

        // Check if it's a command or a callback query for appropriate response
        if (ctx.updateType === 'callback_query' && ctx.callbackQuery.data !== 'menu_subscription') {
            await ctx.editMessageText(message, { parse_mode: 'Markdown', ...subscribeButton });
            return ctx.answerCbQuery('Subscription required.');
        } else if (ctx.updateType === 'message') {
            return ctx.reply(message, { parse_mode: 'Markdown', ...subscribeButton });
        }
    }
};

// --- STANDALONE FUNCTION FOR SUBSCRIPTION LOGIC ---
const handleSubscriptionCheck = async (ctx) => {
    // Unprotected so users can check status and find the subscribe button
    const telegramUser = ctx.from;
    const { is_active, plan, expires_at } = await verifyUserAndCheckSubscription(telegramUser);

    let message;
    let keyboard;
    
    if (is_active) {
        const expiryDate = new Date(expires_at).toLocaleDateString();
        message = `✅ **Subscription Status**\n\nPlan: **${plan.toUpperCase()}**\nStatus: **ACTIVE**\nExpires On: ${expiryDate}`;
        keyboard = Markup.inlineKeyboard([
            [Markup.button.url('Manage Subscription', `${MINI_APP_URL}/subscription`)]
        ]);
    } else {
         message = `⚠️ **Subscription Status**\n\nYour subscription is currently **INACTIVE** or has **EXPIRED**.\n\nUpgrade your plan to unlock full access.`;
        keyboard = Markup.inlineKeyboard([
            [Markup.button.url('🔒 Upgrade Now', `${MINI_APP_URL}/subscription`)]
        ]);
    }
    
    // Use editMessageText for callback queries, reply for commands
    if (ctx.updateType === 'callback_query') {
        // Try to edit the message
        try {
            await ctx.editMessageText(message, { parse_mode: 'Markdown', ...keyboard });
        } catch (e) {
            // If editing fails (e.g., message is too old), just reply
            await ctx.reply(message, { parse_mode: 'Markdown', ...keyboard });
        }
        await ctx.answerCbQuery('Status updated.'); // Acknowledge the button press
    } else {
        // Must be a command, so reply
        await ctx.reply(message, { parse_mode: 'Markdown', ...keyboard });
    }
};


// --- COMMAND HANDLERS (Content is unchanged) ---

bot.command('start', async (ctx) => {
    const telegramUser = ctx.from;
    // Always initialize/check user on start
    const { is_active, plan } = await verifyUserAndCheckSubscription(telegramUser);

    let message;
    if (is_active) {
        message = `👋 Welcome back, **${telegramUser.first_name || 'Trader'}**!\n\nYour **${plan.toUpperCase()}** subscription is **ACTIVE**.`;
    } else {
        message = `👋 Welcome, **${telegramUser.first_name || 'Trader'}**!\n\nYou are on the **FREE** plan. Upgrade your subscription to unlock all tools.`;
    }

    await ctx.reply(message, { 
        parse_mode: 'Markdown', 
        ...createMainMenu() 
    });
});

bot.command('miniapp', subscriptionGuard, async (ctx) => {
    const telegramUser = ctx.from; // Get the user object

    // CONSTRUCT THE URL: Append the '/tma' route and the user's ID as a query parameter
    const miniAppUrlWithId = `${MINI_APP_URL}/tma?tg_id=${telegramUser.id}`;
    await ctx.reply('🚀 Launching the **Telegram Mini App** for a better experience!', {
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard([
            [Markup.button.webApp('Open Dashboard', miniAppUrlWithId)]
        ])
    });
});

// Protected commands
bot.command('referrals', subscriptionGuard, async (ctx) => {
    // This will hit a protected backend endpoint to fetch live data
    await ctx.reply(`🤝 **Referral Info**\n\n_Fetching your data from the backend..._\n\n*Use the Mini App to see full details and claim earnings.*`, {
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard([
            [Markup.button.webApp('Claim Earnings / Details', `${MINI_APP_URL}/referrals`)]
        ])
    });
});

bot.command('bots', subscriptionGuard, async (ctx) => {
    await ctx.reply(`🤖 **Trading Bots Status**\n\n*Forex Scalper Bot:* **Active**\n*Crypto Trend Follower:* **Active**\n\n*Configure your bots inside the Mini App.*`, {
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard([
            [Markup.button.webApp('Configure Bots', `${MINI_APP_URL}/bots-config`)]
        ])
    });
});

bot.command('subscription', handleSubscriptionCheck);
// --- CALLBACK QUERY HANDLERS (Content is unchanged) ---

// Apply subscriptionGuard to protected menu buttons
bot.action('menu_referrals', subscriptionGuard, (ctx) => bot.command('referrals')(ctx));
bot.action('menu_bots', subscriptionGuard, (ctx) => bot.command('bots')(ctx));
bot.action('menu_profile', subscriptionGuard, (ctx) => ctx.reply('👤 **Account Profile**\n\n*View and update your profile details in the Mini App.*', {
    parse_mode: 'Markdown',
    ...Markup.inlineKeyboard([[Markup.button.webApp('Open Profile', `${MINI_APP_URL}/profile`)]])
}));


// Subscription button is not protected, just re-sends the /subscription logic
bot.action('menu_subscription', handleSubscriptionCheck);

// --- LAUNCH FUNCTION (New Export) ---

export const startBot = () => { // <-- New: Wrap launch logic in an exported function
    if (!BOT_TOKEN || !API_BASE_URL || !MINI_APP_URL) {
        console.error("⚠️ [Telegram Bot] Missing required environment variables (BOT_TOKEN, API_BASE_URL, or MINI_APP_URL). Bot will not start.");
        return; 
    }
    
    bot.launch()
        .then(() => console.log('🤖 Telegram Bot started!'))
        .catch(err => console.error('Error starting bot:', err));

    // Enable graceful stop
    process.once('SIGINT', () => bot.stop('SIGINT'));
    process.once('SIGTERM', () => bot.stop('SIGTERM'));
}

// Removed: The old immediate bot.launch() call is removed from the bottom of the file