const express = require("express");
const router = express.Router();
const Stock = require("../models/Stock");
const Product = require("../models/Product");

// GET all stock entries
router.get("/", async (req, res) => {
  const stock = await Stock.find().populate("product");
  res.json(stock);
});

// POST add stock manually
router.post("/", async (req, res) => {
  const { product, type, quantity } = req.body;
  const stock = await Stock.create({ product, type, quantity });

  const prod = await Product.findById(product);
  if (type === "In") prod.stock += Number(quantity);
  else prod.stock -= Number(quantity);
  await prod.save();

  res.json(stock);
});

// DELETE stock entry
router.delete("/:id", async (req, res) => {
  const s = await Stock.findById(req.params.id);
  const prod = await Product.findById(s.product);
  if (s.type === "In") prod.stock -= s.quantity;
  else prod.stock += s.quantity;
  await prod.save();
  await Stock.findByIdAndDelete(req.params.id);

  res.json({ msg: "Stock deleted" });
});

module.exports = router;
