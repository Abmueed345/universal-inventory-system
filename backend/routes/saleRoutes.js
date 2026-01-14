const express = require("express");
const router = express.Router();
const Sale = require("../models/Sale");
const Product = require("../models/Product");
const Stock = require("../models/Stock");

// GET all sales
router.get("/", async (req, res) => {
  const sales = await Sale.find().populate("product");
  res.json(sales);
});

// POST add sale
router.post("/", async (req, res) => {
  const { productId, qty } = req.body;
  const product = await Product.findById(productId);
  if (!product) return res.status(404).json({ error: "Product not found" });
  if (product.stock < qty) return res.status(400).json({ error: "Insufficient stock" });

  product.stock -= qty;
  await product.save();

  const sale = await Sale.create({
    product: product._id,
    qty,
    total: product.price * qty,
  });

  await Stock.create({
    product: product._id,
    type: "Out",
    quantity: qty,
  });

  res.json(sale);
});

module.exports = router;
