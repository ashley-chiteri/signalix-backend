// backend/app.js

import express from 'express';
import router from './routes/api.js'; // Imports the router defined in api.js
import cors from 'cors'; // Necessary for a Mini App/Browser frontend

const app = express();

// --- Global Middleware ---

// 1. Enable CORS for secure communication with the frontend
// You may need to restrict 'origin' in production for security
app.use(cors());

// 2. Body Parser: Allows Express to read JSON data from incoming requests
app.use(express.json());

// --- Main Routes ---

// 1. Health Check / Root Route
app.get('/', (req, res) => {
    res.status(200).send('✅ Signalix Backend API is running.');
});

// 2. API Routes
// All endpoints defined in api.js will be prefixed with /api
// e.g., POST /api/user/init, GET /api/subscription/status/:telegramId
app.use('/api', router); //cite: api.js

// --- Error Handling (Optional but recommended) ---
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ 
        message: 'An unexpected error occurred.',
        error: err.message 
    });
});

export default app;