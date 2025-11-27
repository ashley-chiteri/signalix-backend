// backend/server.js 

import dotenv from "dotenv";
import app from './app.js';
import { startBot } from './bot.js';

dotenv.config();

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`✅ Backend Server running on http://localhost:${PORT}`);
    // Start the Telegram Bot when the server is ready
    startBot();
});