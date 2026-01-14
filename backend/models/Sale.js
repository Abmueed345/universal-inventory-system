// const mongoose = require("mongoose");

// const saleSchema = new mongoose.Schema({
//   product: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: "Product",
//     required: true,
//   },

//   invoiceNo: { type: String, unique: true },


//   qty: {
//     type: Number,
//     required: true,
//   },

//   total: {
//     type: Number,
//     required: true,
//   },

//   // ✅ ADD THIS
//   customerName: {
//     type: String,
//     default: "Unknown",
//   },

//   date: {
//     type: Date,
//     default: Date.now,
//   },
// });



// module.exports = mongoose.model("Sale", saleSchema);


const mongoose = require("mongoose");

const saleItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },

  qty: {
    type: Number,
    required: true,
    min: 1,
  },

  price: {
    type: Number,
    required: true,
  },

  total: {
    type: Number,
    required: true,
  },
});

const saleSchema = new mongoose.Schema({
  invoiceNo: {
    type: String,
    unique: true,
    required: true,
  },

  customerName: {
    type: String,
    default: "Walk-in Customer",
  },

  items: {
    type: [saleItemSchema],
    required: true,
  },

  grandTotal: {
    type: Number,
    required: true,
  },

  createdBy: {
    type: String,
  },

  date: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Sale", saleSchema);
