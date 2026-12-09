const { resolve } = require('node:path');

// Set BASE_PATH when hosting under a subpath (e.g. GitHub Pages: BASE_PATH=/damgo/).
module.exports = {
    base: process.env.BASE_PATH || '/',
    build: {
        rollupOptions: {
            input: {
                main: resolve(__dirname, 'index.html'),
                marketValue: resolve(__dirname, 'market-value.html'),
                privacy: resolve(__dirname, 'privacy.html'),
                terms: resolve(__dirname, 'terms.html'),
                shipping: resolve(__dirname, 'shipping.html'),
                refunds: resolve(__dirname, 'refunds.html'),
                admin: resolve(__dirname, 'admin.html')
            }
        }
    }
};
