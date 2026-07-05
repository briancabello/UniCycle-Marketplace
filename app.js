import './src/infrastructure/config/env.js';
import { testMySQLConnection } from './src/infrastructure/database/mysql/mysqlConnection.js';
import { ensureSessionTable } from './src/infrastructure/session/mysqlSessionStore.js';
import { createExpressApp } from './src/interfaces/web/app/createExpressApp.js';

const PORT = process.env.PORT || 3002;

await testMySQLConnection();
await ensureSessionTable();

const app = createExpressApp();

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
