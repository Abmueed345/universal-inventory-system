const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

// ================= MODELS =================
const Product = require("./models/Product");
const Sale = require("./models/Sale");
const Purchase = require("./models/Purchase");
const Stock = require("./models/Stock");

// ================= ROUTES =================
const productRoutes = require("./routes/productRoutes");
const saleRoutes = require("./routes/saleRoutes");
const purchaseRoutes = require("./routes/purchaseRoutes");
const stockRoutes = require("./routes/stockRoutes");
const authRoutes = require("./routes/authRoutes");

const app = express();

// ================= MIDDLEWARES =================
app.use(cors());
app.use(express.json());

// ================= ROUTES =================
app.use("/api/products", productRoutes);
app.use("/api/sales", saleRoutes);
app.use("/api/purchases", purchaseRoutes);
app.use("/api/stock", stockRoutes);
app.use("/api/auth", authRoutes); // basic template

// ================= CONNECT DB =================
connectDB();

// ================= START SERVER =================
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

process.on("unhandledRejection", err => {
  console.error("Unhandled Rejection:", err);
});
