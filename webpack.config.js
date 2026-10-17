const path = require('path');
const TerserPlugin = require('terser-webpack-plugin');

module.exports = {
    mode: 'production',        // Enables minification
    entry: './src/extension.js',   // Your main file
    output: {
        path: path.resolve(__dirname, 'dist'),
        filename: 'extension.js',
        libraryTarget: 'commonjs2'
    },
    target: 'node',
    externals: {
        vscode: 'commonjs vscode'   // Important for VS Code extensions
    },
    optimization: {
        minimizer: [
            new TerserPlugin({
                terserOptions: {
                    compress: {
                        drop_console: false,   // Change to true if you want to remove console.log
                    },
                    format: {
                        comments: false,
                    },
                },
            }),
        ],
    },
    devtool: 'source-map',       // Helps with debugging
};