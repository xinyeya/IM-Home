const cron = require('node-cron');
const fs = require('fs');
const path = require('path');
const Message = require('./models/Message');
const { isDbReady } = require('./config/db');

const setupCronJobs = () => {
    // Run every day at midnight: '0 0 * * *'
    // For demo/testing, we could run it every minute '* * * * *'
    // But let's use every day at 3 AM: '0 3 * * *'
    cron.schedule('0 3 * * *', async () => {
        console.log('Running daily cleanup task...');
        
        try {
            if (!isDbReady()) return;

            // Let's delete images older than 7 days
            const daysToKeep = 7;
            const thresholdDate = new Date();
            thresholdDate.setDate(thresholdDate.getDate() - daysToKeep);
            
            // Find old image messages
            const oldMessages = await Message.find({
                type: 'image',
                createdAt: { $lt: thresholdDate }
            });
            
            for (const msg of oldMessages) {
                // msg.content is like "/uploads/123-file.png"
                const filename = path.basename(msg.content);
                const filepath = path.join(__dirname, 'public', 'uploads', filename);
                
                // Delete file if exists
                if (fs.existsSync(filepath)) {
                    fs.unlinkSync(filepath);
                }
                
                // Delete message from DB
                await Message.findByIdAndDelete(msg._id);
            }
            console.log(`Cleanup complete. Deleted ${oldMessages.length} old images.`);
        } catch (err) {
            console.error('Error in cleanup task:', err);
        }
    });
};

module.exports = setupCronJobs;
