import cron from 'node-cron';
import { generateDailyReport } from '../services/report.js';
import { createBackup, cleanupOldBackups } from '../services/backup.js';

// Initialize all scheduled tasks
export function initializeScheduler() {
    console.log('⏰ Initializing scheduled tasks...');

    // Generate daily report at midnight (00:00)
    cron.schedule('0 0 * * *', async () => {
        try {
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            const dateStr = yesterday.toISOString().split('T')[0];

            console.log(`📊 Generating daily report for ${dateStr}...`);
            await generateDailyReport(dateStr);
            console.log(`✅ Daily report generated successfully`);
        } catch (error) {
            console.error('❌ Failed to generate daily report:', error);
        }
    });

    // Create automatic backup every day at 2:00 AM
    cron.schedule('0 2 * * *', async () => {
        try {
            console.log('💾 Creating automatic backup...');
            await createBackup('AUTO');
            console.log('✅ Automatic backup created successfully');

            // Cleanup old backups (keep last 30)
            const deleted = await cleanupOldBackups(30);
            if (deleted > 0) {
                console.log(`🗑️  Cleaned up ${deleted} old backups`);
            }
        } catch (error) {
            console.error('❌ Failed to create automatic backup:', error);
        }
    });

    console.log('✅ Scheduled tasks initialized');
    console.log('   - Daily reports: Every day at 00:00');
    console.log('   - Auto backups: Every day at 02:00');
}
