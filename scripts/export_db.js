/**
 * Database Export Script
 * Export all tables from PostgreSQL database to JSON files
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

// PostgreSQL connection pool
const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'sga_db',
    password: process.env.DB_PASSWORD || 'postgres',
    port: process.env.DB_PORT || 5432,
});

/**
 * Get all tables from the database
 */
async function getTables() {
    const result = await pool.query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public'
        ORDER BY table_name
    `);
    return result.rows.map(r => r.table_name);
}

/**
 * Get all data from a table
 * @param {string} tableName - Name of the table
 */
async function getTableData(tableName) {
    const result = await pool.query(`SELECT * FROM ${tableName}`);
    return result.rows;
}

/**
 * Export all tables to JSON
 * @param {string} outputDir - Output directory for JSON files
 */
async function exportAllTables(outputDir = './exports') {
    try {
        // Create output directory if it doesn't exist
        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
        }

        // Get all tables
        const tables = await getTables();
        console.log(`📋 Tablas encontradas: ${tables.length}`);
        console.log(`Tablas: ${tables.join(', ')}\n`);

        const exportData = {
            exportDate: new Date().toISOString(),
            database: process.env.DB_NAME || 'sga_db',
            tables: {}
        };

        // Export each table
        for (const table of tables) {
            console.log(`📤 Exportando tabla: ${table}`);
            const data = await getTableData(table);
            exportData.tables[table] = data;
            console.log(`   - Registros exportados: ${data.length}`);
        }

        // Save to JSON file
        const outputPath = path.join(outputDir, 'database_export.json');
        fs.writeFileSync(outputPath, JSON.stringify(exportData, null, 2));
        console.log(`\n✅ Exportación completada: ${outputPath}`);
        console.log(`📦 Total de registros exportados: ${Object.values(exportData.tables).reduce((sum, arr) => sum + arr.length, 0)}`);

        // Also export individual files for each table
        for (const table of tables) {
            const tableData = exportData.tables[table];
            const tablePath = path.join(outputDir, `${table}.json`);
            fs.writeFileSync(tablePath, JSON.stringify(tableData, null, 2));
        }
        console.log(`📁 Archivos individuales creados en: ${outputDir}/`);

        return exportData;
    } catch (error) {
        console.error('❌ Error durante la exportación:', error);
        throw error;
    } finally {
        await pool.end();
    }
}

/**
 * Export a specific table to JSON
 * @param {string} tableName - Name of the table to export
 * @param {string} outputPath - Output file path
 */
async function exportTable(tableName, outputPath) {
    try {
        const data = await getTableData(tableName);
        fs.writeFileSync(outputPath, JSON.stringify(data, null, 2));
        console.log(`✅ Tabla ${tableName} exportada a ${outputPath} (${data.length} registros)`);
        return data;
    } catch (error) {
        console.error(`❌ Error exportando tabla ${tableName}:`, error);
        throw error;
    }
}

// Run if executed directly
if (require.main === module) {
    const outputDir = process.argv[2] || './exports';
    exportAllTables(outputDir)
        .then(() => {
            console.log('\n🎉 Exportación exitosa!');
            process.exit(0);
        })
        .catch((err) => {
            console.error('\n💥 Error:', err);
            process.exit(1);
        });
}

module.exports = {
    exportAllTables,
    exportTable,
    getTables,
    getTableData
};
