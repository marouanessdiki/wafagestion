require('dotenv').config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const errorHandler = require("./middleware/errorHandler");
const databaseService = require("./services/database");

// Import routes
const uploadRoutes = require("./routes/uploadRoutes");
const metricsRoutes = require("./routes/metricsRoutes");
const optimizeRoutes = require("./routes/optimizeRoutes");
const reportRoutes = require("./routes/reportRoutes");
const aiRoutes = require("./routes/aiRoutes");
const mlRoutes = require("./routes/mlRoutes");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check route
app.get("/", (req, res) => {
  res.json({ 
    message: "Portfolio Analysis Platform API is running 🚀",
    version: "1.0.0",
    endpoints: {
      upload: "/upload",
      metrics: "/metrics",
      optimize: "/optimize",
      report: "/report",
      ai: "/ai",
      ml: "/ml"
    }
  });
});

// API Routes - Direct routes as requested
app.use("/upload", uploadRoutes);
app.use("/metrics", metricsRoutes);
app.use("/optimize", optimizeRoutes);
app.use("/report", reportRoutes);
app.use("/ai", aiRoutes);
app.use("/ml", mlRoutes);

// Error handling middleware (must be last)
app.use(errorHandler);

// Initialize database and start server
async function startServer() {
  try {
    // Initialize database schema
    await databaseService.initialize();
    console.log('✅ Database connected and initialized');

    // Start server
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log(`📊 Portfolio Analysis Platform Backend`);
      console.log(`\nAvailable endpoints:`);
      console.log(`  POST /upload - Upload CSV file with fund data`);
      console.log(`  GET  /metrics/fund/:fundId - Get fund metrics`);
      console.log(`  POST /metrics/portfolio - Get portfolio metrics`);
      console.log(`  POST /optimize - Optimize portfolio`);
      console.log(`  POST /optimize/frontier - Generate efficient frontier`);
      console.log(`  POST /report - Generate portfolio report`);
      console.log(`  POST /ai/insights - Generate AI insights for portfolio`);
      console.log(`  POST /ml/forecast - Forecast fund returns`);
      console.log(`  POST /ml/similar-funds - Get similar funds`);
      console.log(`  POST /ml/classify-portfolio - Classify portfolio style`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n👋 Shutting down server...');
  await databaseService.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n👋 Shutting down server...');
  await databaseService.close();
  process.exit(0);
});