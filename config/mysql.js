import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const pool = mysql.createPool({
    host: process.env.MYSQL_HOST || 'localhost',
    port: Number(process.env.MYSQL_PORT) || 3306,
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'unicycle_marketplace',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

export const db = pool;

export const testMySQLConnection = async () => {
    try {
        const connection = await pool.getConnection();
        console.log(`MySQL Connected to: ${process.env.MYSQL_DATABASE || 'unicycle_marketplace'}`);
        connection.release();
    } catch (error) {
        console.error(`MySQL Connection Error: ${error.message}`);
        process.exit(1);
    }
};
