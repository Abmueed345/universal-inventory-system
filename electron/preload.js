// const { contextBridge, ipcRenderer } = require("electron");

// contextBridge.exposeInMainWorld("electronAPI", {

//   // ================= AUTH =================
//   login: (username, password) =>
//     ipcRenderer.invoke("login", username, password),

//   getCurrentUser: () =>
//     ipcRenderer.invoke("get-current-user"),

//   logout: () =>
//     ipcRenderer.invoke("logout-user"),

//   addUser: (data) =>
//   ipcRenderer.invoke("add-user", data),



//   // ================= DASHBOARD =================
//   getDashboard: () =>
//     ipcRenderer.invoke("get-dashboard"),


//   // ================= PRODUCTS =================
//   getProducts: () =>
//     ipcRenderer.invoke("get-products"),

//   getProduct: (id) =>
//     ipcRenderer.invoke("get-product", id),

//   addProduct: (data) =>
//     ipcRenderer.invoke("add-product", data),

//   updateProduct: (id, data) =>
//     ipcRenderer.invoke("update-product", id, data),

//   deleteProduct: (id) =>
//     ipcRenderer.invoke("delete-product", id),


//   // ================= SALES =================
//   getSales: () =>
//     ipcRenderer.invoke("get-sales"),

//   addSale: (productId, qty, customerName) =>
//     ipcRenderer.invoke("add-sale", productId, qty, customerName),

//   deleteSale: (id) =>
//     ipcRenderer.invoke("delete-sale", id),

//   getSaleById: (id) => ipcRenderer.invoke("get-sale-by-id", id),



//   // ================= PURCHASES =================
//   getPurchases: () =>
//     ipcRenderer.invoke("get-purchases"),

//   addPurchase: (productId, qty, price, supplierName) =>
//     ipcRenderer.invoke(
//       "add-purchase",
//       productId,
//       qty,
//       price,
//       supplierName
//     ),

//   deletePurchase: (id) =>
//     ipcRenderer.invoke("delete-purchase", id),


//   // ================= STOCK =================
//   getStock: () =>
//     ipcRenderer.invoke("get-stock"),


//   // ================= REPORTS =================
//   getReports: () =>
//     ipcRenderer.invoke("get-reports"),

//   getReportsByDate: (fromDate, toDate) =>
//     ipcRenderer.invoke(
//       "get-reports-by-date",
//       fromDate,
//       toDate
//     ),


//   // ================= SUMMARY =================
//   getDailySummary: () =>
//     ipcRenderer.invoke("get-daily-summary"),

//   getMonthlySummary: () =>
//     ipcRenderer.invoke("get-monthly-summary"),


//   // ================= CHARTS =================
//   getDailySalesChart: () =>
//     ipcRenderer.invoke("get-daily-sales-chart"),
//   getMonthlyProfitChart: () =>
//     ipcRenderer.invoke("get-monthly-profit-chart"),

//   getCategorySalesChart: () =>
//     ipcRenderer.invoke("get-category-sales-chart"),


//   // ================= EXPORT =================
//   exportPDF: (htmlContent) =>
//     ipcRenderer.invoke("export-report-pdf", htmlContent),

//   exportExcel: () =>
//     ipcRenderer.invoke("export-report-excel"),


//   // ================= PRINT =================
//   printReport: (htmlContent) =>
//     ipcRenderer.invoke("print-report", htmlContent),

//   printSingleSale: (saleId) =>
//     ipcRenderer.invoke("print-single-sale", saleId),

//   printSinglePurchase: (purchaseId) =>
//     ipcRenderer.invoke("print-single-purchase", purchaseId),
// });


const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {

  // ================= AUTH =================
  login: (username, password) =>
    ipcRenderer.invoke("login", username, password),

  getCurrentUser: () =>
    ipcRenderer.invoke("get-current-user"),

  logout: () =>
    ipcRenderer.invoke("logout-user"),

  addUser: (data) =>
    ipcRenderer.invoke("add-user", data),


  // ================= DASHBOARD =================
  getDashboard: () =>
    ipcRenderer.invoke("get-dashboard"),


  // ================= PRODUCTS =================
  getProducts: () =>
    ipcRenderer.invoke("get-products"),

  getProduct: (id) =>
    ipcRenderer.invoke("get-product", id),

  addProduct: (data) =>
    ipcRenderer.invoke("add-product", data),

  updateProduct: (id, data) =>
    ipcRenderer.invoke("update-product", id, data),

  deleteProduct: (id) =>
    ipcRenderer.invoke("delete-product", id),


  // ================= SALES =================
  getSales: () =>
    ipcRenderer.invoke("get-sales"),

  /**
   * customerName: "Ali"
   * items: [
   *   { productId, qty },
   *   { productId, qty }
   * ]
   */
  addSale: (customerName, items) =>
    ipcRenderer.invoke("add-multi-sale", customerName, items),

  deleteSale: (id) =>
    ipcRenderer.invoke("delete-sale", id),

  getSaleById: (id) =>
    ipcRenderer.invoke("get-sale-by-id", id),


  // ================= PURCHASES =================
  getPurchases: () =>
    ipcRenderer.invoke("get-purchases"),

  addPurchase: (productId, qty, price, supplierName) =>
    ipcRenderer.invoke(
      "add-purchase",
      productId,
      qty,
      price,
      supplierName
    ),

  deletePurchase: (id) =>
    ipcRenderer.invoke("delete-purchase", id),


  // ================= STOCK =================
  getStock: () =>
    ipcRenderer.invoke("get-stock"),


  // ================= REPORTS =================
  getReports: () =>
    ipcRenderer.invoke("get-reports"),

  getReportsByDate: (fromDate, toDate) =>
    ipcRenderer.invoke(
      "get-reports-by-date",
      fromDate,
      toDate
    ),


  // ================= SUMMARY =================
  getDailySummary: () =>
    ipcRenderer.invoke("get-daily-summary"),

  getMonthlySummary: () =>
    ipcRenderer.invoke("get-monthly-summary"),


  // ================= CHARTS =================
  getDailySalesChart: () =>
    ipcRenderer.invoke("get-daily-sales-chart"),

  getMonthlyProfitChart: () =>
    ipcRenderer.invoke("get-monthly-profit-chart"),

  getCategorySalesChart: () =>
    ipcRenderer.invoke("get-category-sales-chart"),


  // ================= EXPORT =================
  exportPDF: (htmlContent) =>
    ipcRenderer.invoke("export-report-pdf", htmlContent),

  exportExcel: () =>
    ipcRenderer.invoke("export-report-excel"),


  // ================= PRINT =================
  printReport: (htmlContent) =>
    ipcRenderer.invoke("print-report", htmlContent),

  printSingleSale: (saleId) =>
    ipcRenderer.invoke("print-single-sale", saleId),

  printSinglePurchase: (purchaseId) =>
    ipcRenderer.invoke("print-single-purchase", purchaseId),
});
