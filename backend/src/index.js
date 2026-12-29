import dotenv from 'dotenv'
import DB_Connect from './db/index.js';
import { app } from './app.js';
dotenv.config({
    path : './.env'
})

DB_Connect()
    .then(() => {
        const PORT = process.env.PORT || 8000;

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    })
    .catch((error) => {
        console.error("Server startup failed:", error);
        process.exit(1);
    });
