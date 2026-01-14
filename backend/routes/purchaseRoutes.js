const express = require("express");
const router = express.Router();
const Purchase = require("../models/Purchase");
const Product = require("../models/Product");
const Stock = require("../models/Stock");

// GET all purchases
router.get("/", async (req, res) => {
  const purchases = await Purchase.find().populate("product");
  res.json(purchases);
});

// POST add purchase
router.post("/", async (req, res) => {
  const { product, qty, price, supplier } = req.body;
  const purchase = await Purchase.create({ product, qty, price, supplier });

  const prod = await Product.findById(product);
  prod.stock += Number(qty);
  await prod.save();

  await Stock.create({
    product,
    type: "In",
    quantity: qty,
  });

  res.json(purchase);
});

module.exports = router;
