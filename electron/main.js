
function requireRole(roles = []) {
  if (!currentUser) {
    throw new Error("Not logged in");
  }

  if (!roles.includes(currentUser.role)) {
    throw new Error("Permission denied");
  }
}



const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const mongoose = require("mongoose");

// Models
const Product = require("../backend/models/Product");
const Sale = require("../backend/models/Sale");
const Purchase = require("../backend/models/Purchase");
const Stock = require("../backend/models/Stock");
const bcrypt = require("bcrypt");
const User = require("../backend/models/User");

const ExcelJS = require("exceljs");
//const DELETE_PASSWORD = "1234";
const DELETE_PASSWORD = "1234"; // apna password


async function createDefaultAdmin() {
  const admin = await User.findOne({ role: "admin" });
  if (!admin) {
    const hash = await bcrypt.hash("admin123", 10);
    await User.create({
      username: "admin",
      password: hash,
      role: "admin",
    });
    console.log("Default admin created (admin / admin123)");
  }
}


let currentUser = null; // ya declare kar lo upar

ipcMain.handle("login", async (e, username, password) => {
  const user = await User.findOne({ username });
  if (!user) return null;

  const ok = await bcrypt.compare(password, user.password);
  if (!ok) return null;

  currentUser = {
    id: user._id.toString(),
    username: user.username,
    role: user.role,
  };

  return currentUser;
});


ipcMain.handle("get-current-user", async () => {
  return currentUser;
});

ipcMain.handle("logout-user", async () => {
  currentUser = null;
  return true;
});

ipcMain.handle("delete-sale", async (e, id) => {
  if (!currentUser || currentUser.role !== "admin") {
    throw new Error("Permission denied");
  }
  await Sale.findByIdAndDelete(id);
  return true;
});

ipcMain.handle("delete-purchase", async (e, id) => {
  if (!currentUser || currentUser.role !== "admin") {
    throw new Error("Permission denied");
  }
  await Purchase.findByIdAndDelete(id);
  return true;
});


ipcMain.handle("add-user", async (e, data) => {
  if (!currentUser || currentUser.role !== "admin") {
    throw new Error("Only admin can add users");
  }

  const exists = await User.findOne({ username: data.username });
  if (exists) throw new Error("User already exists");

  const hash = await bcrypt.hash(data.password, 10);

  await User.create({
    username: data.username,
    password: hash,
    role: data.role,
  });

  return true;
});


ipcMain.handle("logout", async () => {
  // currentUser ko null karo
  currentUser = null;
  return true;
});


// ipcMain.handle("get-sale-by-id", async (e, id) => {
//   requireRole(["admin", "manager", "cashier"]);

//   const sale = await Sale.findById(id).populate("product");
//   if (!sale) throw new Error("Sale not found");

//   return {
//     ...sale.toObject(),
//     _id: sale._id.toString(),
//     product: {
//       ...sale.product.toObject(),
//       _id: sale.product._id.toString()
//     }
//   };
// });

ipcMain.handle("get-sale-by-id", async (e, id) => {
  requireRole(["admin", "manager", "cashier"]);
  const sale = await Sale.findById(id)
    .populate("items.product");

  return {
    ...sale.toObject(),
    _id: sale._id.toString()
  };
});




ipcMain.handle("export-report-excel", async () => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Report");

  sheet.columns = [
    { header: "Date", key: "date", width: 15 },
    { header: "Type", key: "type", width: 15 },
    { header: "Product", key: "product", width: 20 },
    { header: "Qty", key: "qty", width: 10 },
    { header: "Total", key: "total", width: 15 },
  ];

  // const sales = await Sale.find().populate("product");
  // sales.forEach(s => {
  //   sheet.addRow({
  //     date: s.date.toISOString().split("T")[0],
  //     type: "Sale",
  //     product: s.product?.name,
  //     qty: s.qty,
  //     total: s.total,
  //   });
  // });

  const sales = await Sale.find().populate("items.product");

sales.forEach(s => {
  s.items.forEach(i => {
    sheet.addRow({
      date: s.date.toISOString().split("T")[0],
      type: "Sale",
      product: i.product.name,
      qty: i.qty,
      total: i.total,
    });
  });
});


  const purchases = await Purchase.find().populate("product");
  purchases.forEach(p => {
    sheet.addRow({
      date: p.date.toISOString().split("T")[0],
      type: "Purchase",
      product: p.product?.name,
      qty: p.qty,
      total: p.qty * p.price,
    });
  });

  const { filePath } = await dialog.showSaveDialog({
    title: "Save Excel Report",
    defaultPath: "report.xlsx",
    filters: [{ name: "Excel", extensions: ["xlsx"] }],
  });

  if (filePath) {
    await workbook.xlsx.writeFile(filePath);
  }

  return true;
});


ipcMain.handle("print-report", async (event, htmlContent) => {
  const win = new BrowserWindow({ show: false });
  await win.loadURL(
    "data:text/html;charset=utf-8," + encodeURIComponent(htmlContent)
  );

  win.webContents.print({ silent: false });
  return true;
});





ipcMain.handle("get-daily-summary", async () => {
  const sales = await Sale.aggregate([
    {
      $group: {
        _id: {
          day: { $dateToString: { format: "%Y-%m-%d", date: "$date" } }
        },
        totalSales: { $sum: "$grandTotal" }
      }
    }
  ]);

  const purchases = await Purchase.aggregate([
    {
      $group: {
        _id: {
          day: { $dateToString: { format: "%Y-%m-%d", date: "$date" } }
        },
        totalPurchases: { $sum: { $multiply: ["$qty", "$price"] } }
      }
    }
  ]);

  const map = {};

  sales.forEach(s => {
    map[s._id.day] = {
      date: s._id.day,
      sales: s.totalSales,
      purchases: 0,
    };
  });

  purchases.forEach(p => {
    if (!map[p._id.day]) {
      map[p._id.day] = {
        date: p._id.day,
        sales: 0,
        purchases: p.totalPurchases,
      };
    } else {
      map[p._id.day].purchases = p.totalPurchases;
    }
  });

  return Object.values(map).map(d => ({
    ...d,
    profit: d.sales - d.purchases
  }));
});


ipcMain.handle("get-monthly-summary", async () => {
  const sales = await Sale.aggregate([
    {
      $group: {
        _id: {
          month: { $dateToString: { format: "%Y-%m", date: "$date" } }
        },
        totalSales: {$sum: "$grandTotal" }
      }
    }
  ]);

  const purchases = await Purchase.aggregate([
    {
      $group: {
        _id: {
          month: { $dateToString: { format: "%Y-%m", date: "$date" } }
        },
        totalPurchases: { $sum: { $multiply: ["$qty", "$price"] } }
      }
    }
  ]);

  const map = {};

  sales.forEach(s => {
    map[s._id.month] = {
      month: s._id.month,
      sales: s.totalSales,
      purchases: 0,
    };
  });

  purchases.forEach(p => {
    if (!map[p._id.month]) {
      map[p._id.month] = {
        month: p._id.month,
        sales: 0,
        purchases: p.totalPurchases,
      };
    } else {
      map[p._id.month].purchases = p.totalPurchases;
    }
  });

  return Object.values(map).map(m => ({
    ...m,
    profit: m.sales - m.purchases
  }));
});

ipcMain.handle("get-daily-sales-chart", async () => {
  const data = await Sale.aggregate([
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$date" } },
        total: { $sum: "$grandTotal" }
      }
    },
    { $sort: { "_id": 1 } }
  ]);
  return data;
});


ipcMain.handle("get-monthly-profit-chart", async () => {
  const sales = await Sale.aggregate([
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m", date: "$date" } },
        totalSales: { $sum: "$grandTotal"}
      }
    }
  ]);

  const purchases = await Purchase.aggregate([
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m", date: "$date" } },
        totalPurchases: {
          $sum: { $multiply: ["$qty", "$price"] }
        }
      }
    }
  ]);

  const map = {};
  sales.forEach(s => {
    map[s._id] = { month: s._id, sales: s.totalSales, purchases: 0 };
  });

  purchases.forEach(p => {
    if (!map[p._id]) {
      map[p._id] = { month: p._id, sales: 0, purchases: p.totalPurchases };
    } else {
      map[p._id].purchases = p.totalPurchases;
    }
  });

  return Object.values(map).map(m => ({
    month: m.month,
    profit: m.sales - m.purchases
  }));
});


ipcMain.handle("get-category-sales-chart", async () => {
  const data = await Sale.aggregate([
    {
      $lookup: {
        from: "products",
        localField: "items.product",
        foreignField: "_id",
        as: "product"
      }
    },
    { $unwind: "$product" },
    {
      $group: {
        _id: "$product.category",
        total: { $sum: "$grandTotal" }
      }
    }
  ]);
  return data;
});

// ipcMain.handle("print-single-sale", async (e, saleId) => {
//   const sale = await Sale.findById(saleId).populate("product");

//   const html = `
//     <h2>Customer Bill</h2>
//     <p>Product: ${sale.product.name}</p>
//     <p>Qty: ${sale.qty}</p>
//     <p>Total: ${sale.total}</p>
//     <p>Date: ${sale.date.toLocaleString()}</p>
//   `;

//   const win = new BrowserWindow({ show: false });
//   await win.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(html));
//   win.webContents.print({ silent: false });
// });

// ipcMain.handle("print-single-purchase", async (e, id) => {
//   const p = await Purchase.findById(id).populate("product");

//   const html = `
//     <h2>Purchase Receipt</h2>
//     <p>Product: ${p.product.name}</p>
//     <p>Qty: ${p.qty}</p>
//     <p>Price: ${p.price}</p>
//     <p>Date: ${p.date.toLocaleString()}</p>
//   `;

//   const win = new BrowserWindow({ show: false });
//   await win.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(html));
//   win.webContents.print({ silent: false });
// });

ipcMain.handle("print-single-purchase", async (e, purchaseId) => {
  requireRole(["admin", "manager"]);

  const purchase = await Purchase.findById(purchaseId)
    .populate("product");

  if (!purchase) throw new Error("Purchase not found");

  const html = `
    <h2>Purchase Receipt</h2>
    <p><b>Supplier:</b> ${purchase.supplierName}</p>
    <p><b>Date:</b> ${new Date(purchase.date).toLocaleString()}</p>

    <table border="1" width="100%" cellpadding="5">
      <tr>
        <th>Product</th>
        <th>Qty</th>
        <th>Price</th>
        <th>Total</th>
      </tr>
      <tr>
        <td>${purchase.product.name}</td>
        <td>${purchase.qty}</td>
        <td>${purchase.price}</td>
        <td>${purchase.qty * purchase.price}</td>
      </tr>
    </table>

    <h3>Total: ${purchase.qty * purchase.price}</h3>
  `;

  const win = new BrowserWindow({ show: false });
  await win.loadURL(
    "data:text/html;charset=utf-8," + encodeURIComponent(html)
  );
  win.webContents.print({ silent: false });
});



ipcMain.handle("print-single-sale", async (e, saleId) => {
  const sale = await Sale.findById(saleId)
    .populate("items.product");

  const rows = sale.items.map(i => `
    <tr>
      <td>${i.product.name}</td>
      <td>${i.qty}</td>
      <td>${i.price}</td>
      <td>${i.total}</td>
    </tr>
  `).join("");

  const html = `
    <h2>Invoice ${sale.invoiceNo}</h2>
    <p>Customer: ${sale.customerName}</p>
    <table border="1" width="100%">
      <tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr>
      ${rows}
    </table>
    <h3>Total: ${sale.grandTotal}</h3>
  `;

  const win = new BrowserWindow({ show: false });
  await win.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(html));
  win.webContents.print({ silent: false });
});



// DB Connection
const connectDB = require("../backend/config/db");

let mainWindow;

// ================= WINDOW =================
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, "../frontend/dashboard.html"));
}

// ================= APP =================
app.whenReady().then(async () => {
  await connectDB();
  await createDefaultAdmin();
  console.log("MongoDB connected in Electron main process");
  
  createWindow();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

// ================= DASHBOARD =================
ipcMain.handle("get-dashboard", async () => {
  const products = await Product.find();
  const sales = await Sale.find();
  const purchases = await Purchase.find();

  return {
    products: products.length,
    sales: sales.length,
    purchases: purchases.length,
    lowStock: products.filter(p => p.stock < 5).length,
  };
});

// ================= PRODUCTS =================
ipcMain.handle("get-products", async () => {
  const products = await Product.find();
  return products.map(p => ({ ...p.toObject(), _id: p._id.toString() }));
});

ipcMain.handle("get-product", async (e, id) => {
  const p = await Product.findById(id);
  if (!p) return null;
  return { ...p.toObject(), _id: p._id.toString() };
});

ipcMain.handle("add-product", async (e, data) => {
  requireRole(["admin", "manager"]);
  const product = await Product.create(data);
  return { ...product.toObject(), _id: product._id.toString() };
});

ipcMain.handle("update-product", async (e, id, data) => {
  requireRole(["admin", "manager"]);
  await Product.findByIdAndUpdate(id, data);
  return true;
});


ipcMain.handle("delete-product", async (e, id) => {
  requireRole(["admin"]);

  await Product.findByIdAndDelete(id);
  return true;
});



// ================= SALES =================
// ipcMain.handle("get-sales", async () => {
//   const sales = await Sale.find().populate("product");
//   return sales.map(s => ({
//     ...s.toObject(),
//     _id: s._id.toString(),
//     product: s.product ? { ...s.product.toObject(), _id: s.product._id.toString() } : null,
//   }));
// });

ipcMain.handle("get-sales", async () => {
  const sales = await Sale.find()
    .populate("items.product");

  return sales.map(s => ({
    ...s.toObject(),
    _id: s._id.toString()
  }));
});



// ipcMain.handle("add-sale", async (e, productId, qty, customerName) => {

//   const product = await Product.findById(productId);
//   if (!product || product.stock < qty) {
//     throw new Error("Invalid sale");
//   }

//   const invoiceNo = await generateInvoiceNo();

//   product.stock -= qty;
//   await product.save();

//   const sale = await Sale.create({
//     invoiceNo,
//     product: product._id,
//     qty,
//     price: product.price,
//     total: product.price * qty,
//     customerName,
//     date: new Date(),
//     createdBy: currentUser.username
//   });

//   await Stock.create({
//     product: product._id,
//     type: "Out",
//     quantity: qty,
//     ref: invoiceNo,
//     date: new Date(),
//   });

//   return sale;
// });


// ================= MULTI PRODUCT SALE =================
ipcMain.handle("add-multi-sale", async (e, customerName, items) => {
  requireRole(["admin", "manager", "cashier"]);

  if (!items || !items.length) {
    throw new Error("No items in invoice");
  }

  const invoiceNo = await generateInvoiceNo();
  let grandTotal = 0;

  const saleItems = [];

  for (const i of items) {
    const product = await Product.findById(i.productId);
    if (!product || product.stock < i.qty) {
      throw new Error(`Stock issue for ${product?.name}`);
    }

    product.stock -= i.qty;
    await product.save();

    const total = product.price * i.qty;
    grandTotal += total;

    saleItems.push({
      product: product._id,
      qty: i.qty,
      price: product.price,
      total
    });

    await Stock.create({
      product: product._id,
      type: "Out",
      quantity: i.qty,
      ref: invoiceNo,
      date: new Date()
    });
  }

  const sale = await Sale.create({
    invoiceNo,
    customerName,
    items: saleItems,
    grandTotal,
    createdBy: currentUser.username,
    date: new Date()
  });

  return {
    ...sale.toObject(),
    _id: sale._id.toString()
  };
});




// ================= PURCHASE =================
ipcMain.handle("get-purchases", async () => {
  const purchases = await Purchase.find().populate("product");
  return purchases.map(p => ({
    ...p.toObject(),
    _id: p._id.toString(),
    product: p.product ? { ...p.product.toObject(), _id: p.product._id.toString() } : null,
  }));
});


ipcMain.handle("add-purchase", async (e, productId, qty, price, supplierName) => {
  requireRole(["admin", "manager"]);

  const product = await Product.findById(productId);
  if (!product) throw new Error("Product not found");

  product.stock += qty;
  await product.save();

  await Purchase.create({
    product: product._id,
    qty,
    price,
    supplierName,
    createdBy: currentUser.username,
  });

  await Stock.create({
    product: product._id,
    type: "In",
    quantity: qty,
    date: new Date(),
  });

  return true;
});


// ================= STOCK =================
ipcMain.handle("get-stock", async () => {
  const stock = await Stock.find().populate("product");
  return stock.map(s => ({
    ...s.toObject(),
    _id: s._id.toString(),
    product: s.product ? { ...s.product.toObject(), _id: s.product._id.toString() } : null,
  }));
});

// ================= REPORTS =================
// ipcMain.handle("get-reports", async () => {
//   requireRole(["admin", "manager"]);
//   const products = await Product.find();
//   const sales = await Sale.find();
//   const purchases = await Purchase.find();

//   let itemWise = [];
//   let totalProfit = 0;

//   products.forEach(p => {
//     const productSales = sales.filter(s => s.product.toString() === p._id.toString());
//     const productPurchases = purchases.filter(x => x.product.toString() === p._id.toString());

//     const saleAmount = productSales.reduce((t, s) => t + s.total, 0);
//     const purchaseAmount = productPurchases.reduce((t, x) => t + (x.qty * x.price), 0);

//     const profit = saleAmount - purchaseAmount;
//     totalProfit += profit;

//     itemWise.push({
//       name: p.name,
//       saleAmount,
//       purchaseAmount,
//       profit
//     });
//   });

//   return {
//     itemWise,
//     totalProfit
//   };
// });


ipcMain.handle("get-reports", async () => {
  requireRole(["admin", "manager"]);

  const products = await Product.find();
  const sales = await Sale.find();
  const purchases = await Purchase.find();

  let itemWise = [];
  let totalProfit = 0;

  products.forEach(p => {
    let saleAmount = 0;

    // ✅ MULTI PRODUCT SALES
    sales.forEach(s => {
      if (Array.isArray(s.items)) {
        s.items.forEach(i => {
          if (i.product.toString() === p._id.toString()) {
            saleAmount += i.total;
          }
        });
      }
    });

    const purchaseAmount = purchases
      .filter(x => x.product.toString() === p._id.toString())
      .reduce((t, x) => t + (x.qty * x.price), 0);

    const profit = saleAmount - purchaseAmount;
    totalProfit += profit;

    itemWise.push({
      name: p.name,
      saleAmount,
      purchaseAmount,
      profit
    });
  });

  return { itemWise, totalProfit };
});



// ipcMain.handle("get-reports-by-date", async (e, fromDate, toDate) => {
//   const from = new Date(fromDate);
//   const to = new Date(toDate);
//   to.setHours(23, 59, 59, 999);

//   // SALES
//   const sales = await Sale.find({
//     date: { $gte: from, $lte: to },
//   }).populate("product");

//   // PURCHASES
//   const purchases = await Purchase.find({
//     date: { $gte: from, $lte: to },
//   }).populate("product");

//   return {
//     sales: sales.map(s => ({
//       type: "Sale",
//       product: s.product?.name || "Unknown",
//       qty: s.qty,
//       total: s.total,
//       date: s.date,
//     })),
//     purchases: purchases.map(p => ({
//       type: "Purchase",
//       product: p.product?.name || "Unknown",
//       qty: p.qty,
//       total: p.qty * p.price,
//       date: p.date,
//     })),
//   };
// });

ipcMain.handle("get-reports-by-date", async (e, fromDate, toDate) => {
  const from = new Date(fromDate);
  const to = new Date(toDate);
  to.setHours(23, 59, 59, 999);

  const sales = await Sale.find({
    date: { $gte: from, $lte: to }
  }).populate("items.product");

  const purchases = await Purchase.find({
    date: { $gte: from, $lte: to }
  }).populate("product");

  let saleRows = [];

  sales.forEach(s => {
    s.items.forEach(i => {
      saleRows.push({
        type: "Sale",
        product: i.product.name,
        qty: i.qty,
        total: i.total,
        date: s.date
      });
    });
  });

  return {
    sales: saleRows,
    purchases: purchases.map(p => ({
      type: "Purchase",
      product: p.product.name,
      qty: p.qty,
      total: p.qty * p.price,
      date: p.date
    }))
  };
});



// Printer//

async function generateInvoiceNo() {
  const count = await Sale.countDocuments();
  const year = new Date().getFullYear();
  return `INV-${year}-${String(count + 1).padStart(5, "0")}`;
}



const fs = require("fs");
const { dialog } = require("electron");

ipcMain.handle("export-report-pdf", async (event, htmlContent) => {
  const win = new BrowserWindow({
    show: false,
    webPreferences: { sandbox: false }
  });

  await win.loadURL(
    "data:text/html;charset=utf-8," + encodeURIComponent(htmlContent)
  );

  const pdf = await win.webContents.printToPDF({
    marginsType: 1,
    printBackground: true,
    pageSize: "A4",
  });

  const { filePath } = await dialog.showSaveDialog({
    title: "Save Report PDF",
    defaultPath: "report.pdf",
    filters: [{ name: "PDF Files", extensions: ["pdf"] }],
  });

  if (filePath) {
    fs.writeFileSync(filePath, pdf);
  }

  win.close();
  return true;
});


