function formatDateTime(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleString(); // date + time
}


// ================= GLOBAL =================
let currentEditProductId = null;


// ================= PAGE LOADER =================


async function loadPage(page) {

  const user = await window.electronAPI.getCurrentUser();

if (!user) {
  console.warn("No user logged in");
  location.href = "login.html";
  return;
}


  const content = document.getElementById("pageContent");

  // ================= DASHBOARD =================
  if (page === "dashboard") {
    content.innerHTML = `
      <h3 class="mb-4">Dashboard</h3>
      <div class="row g-4 mb-4">
        <div class="col-md-3"><div class="card text-center shadow-sm p-3 bg-primary text-white rounded"><h5>Products</h5><h3 id="dp">0</h3></div></div>
        <div class="col-md-3"><div class="card text-center shadow-sm p-3 bg-warning text-dark rounded"><h5>Low Stock</h5><h3 id="ls">0</h3></div></div>
        <div class="col-md-3"><div class="card text-center shadow-sm p-3 bg-success text-white rounded"><h5>Sales</h5><h3 id="ds">0</h3></div></div>
        <div class="col-md-3"><div class="card text-center shadow-sm p-3 bg-info text-white rounded"><h5>Purchases</h5><h3 id="dpur">0</h3></div></div>
      </div>

      <div class="row mt-4">
  <div class="col-md-6">
    <canvas id="dailySalesChart"></canvas>
  </div>
  <div class="col-md-6">
    <canvas id="monthlyProfitChart"></canvas>
  </div>
</div>

<div class="row mt-4">
  <div class="col-md-6">
    <canvas id="categorySalesChart"></canvas>
  </div>
</div>


    `;

    loadDailySalesChart();
loadMonthlyProfitChart();
loadCategorySalesChart();


    const d = await window.electronAPI.getDashboard();
    dp.innerText = d.products;
    ls.innerText = d.lowStock;
    ds.innerText = d.sales;
    dpur.innerText = d.purchases;



if (user.role !== "admin") {
  document.querySelectorAll(".admin-only")
    .forEach(b => b.style.display = "none");
}

if (user.role === "cashier") {
  const reportsMenu = document.querySelector("#reportsMenu");
  if (reportsMenu) reportsMenu.style.display = "none";
}



  }

  // ================= PRODUCTS =================
  if (page === "products") {
    content.innerHTML = `
      <button class="btn btn-primary mb-3" onclick="openProductModal()">Add Product</button>
      <div class="table-responsive">
      <table class="table table-striped table-hover shadow-sm rounded">
        <thead class="table-dark"><tr><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Action</th></tr></thead>
        <tbody id="productTable"></tbody>
      </table>
      </div>

      <div class="modal fade" id="productModal">
        <div class="modal-dialog modal-dialog-centered">
          <form class="modal-content p-3" id="productForm">
            <div class="modal-body">
              <input id="pName" class="form-control mb-2" placeholder="Name" required>
              <input id="pCategory" class="form-control mb-2" placeholder="Category" required>
              <input id="pPrice" type="number" class="form-control mb-2" placeholder="Price" required>
              <input id="pStock" type="number" class="form-control mb-2" placeholder="Stock" required>
              <button class="btn btn-success w-100">Save</button>
            </div>
          </form>
        </div>
      </div>
    `;
    loadProducts();

    productForm.onsubmit = async e => {
      e.preventDefault();
      const data = { name: pName.value, category: pCategory.value, price: Number(pPrice.value), stock: Number(pStock.value) };
      if (currentEditProductId)
        await window.electronAPI.updateProduct(currentEditProductId, data);
      else
        await window.electronAPI.addProduct(data);
      bootstrap.Modal.getInstance(productModal).hide();
      loadProducts();
    };
  }

  // // ================= SALES =================
  // if (page === "sales") {
  //   content.innerHTML = `
  //     <button class="btn btn-primary mb-3" onclick="openSaleModal()">Add Sale</button>
  //     <div class="table-responsive">
  //     <table class="table table-striped table-hover shadow-sm rounded">
  //       <thead class="table-dark"><tr><th>Product</th><th>Customer</th><th>Qty</th><th>Total</th> <th>Date & Time</th> <th>Action</th> </tr></thead>
  //       <tbody id="salesTable"></tbody>
  //     </table>
  //     </div>

  //     <div class="modal fade" id="saleModal">
  //       <div class="modal-dialog modal-dialog-centered">
  //         <form class="modal-content p-3" id="saleForm">
  //           <div class="modal-body">
  //             <input id="saleCustomer" class="form-control mb-2" placeholder="Customer Name">
  //             <select id="saleProduct" class="form-control mb-2"></select>
  //             <input id="saleQty" type="number" class="form-control mb-2" placeholder="Quantity" min="1">
  //             <button class="btn btn-success w-100">Save</button>
  //           </div>
  //         </form>
  //       </div>
  //     </div>
  //   `;
  //   loadSales();
  // }

  // ================= SALES =================
if (page === "sales") {
  content.innerHTML = `
    <button class="btn btn-primary mb-3" onclick="openSaleModal()">
      Add Sale
    </button>

    <div class="table-responsive">
      <table class="table table-striped table-hover shadow-sm rounded">
        <thead class="table-dark">
          <tr>
            <th>Invoice</th>
            <th>Customer</th>
            <th>Total</th>
            <th>Date & Time</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody id="salesTable"></tbody>
      </table>
    </div>

    <!-- MULTI PRODUCT SALE MODAL -->
    <div class="modal fade" id="saleModal">
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <form class="modal-content p-3" id="saleForm">
          <div class="modal-body">

            <input id="saleCustomer"
              class="form-control mb-2"
              placeholder="Customer Name">

   


            <table class="table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Qty</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody id="saleItems"></tbody>
            </table>

            <button type="button"
              class="btn btn-sm btn-secondary mb-2"
              onclick="addSaleRow()">
              ➕ Add Product
            </button>

            <button class="btn btn-success w-100">
              Save Invoice
            </button>

          </div>
        </form>
      </div>
    </div>
  `;

  loadSales();
}


  // ================= PURCHASE =================
  if (page === "purchase") {
    content.innerHTML = `
      <button class="btn btn-primary mb-3" onclick="openPurchaseModal()">Add Purchase</button>
      <div class="table-responsive">
      <table class="table table-striped table-hover shadow-sm rounded">
        <thead class="table-dark"><tr><th>Product</th><th>Vendor</th><th>Qty</th><th>Total</th><th>Date & Time</th> <th>Action</th></tr></thead>
        <tbody id="purchaseTable"></tbody>
      </table>
      </div>

      <div class="modal fade" id="purchaseModal">
        <div class="modal-dialog modal-dialog-centered">
          <form class="modal-content p-3" id="purchaseForm">
            <div class="modal-body">
              <input id="purchaseVendor" class="form-control mb-2" placeholder="Vendor Name">
              <select id="purchaseProduct" class="form-control mb-2"></select>
              <input id="purchaseQty" type="number" class="form-control mb-2" placeholder="Qty" min="1">
              <input id="purchasePrice" type="number" class="form-control mb-2" placeholder="Price" min="0">
              <button class="btn btn-success w-100">Save</button>
            </div>
          </form>
        </div>
      </div>
    `;
    loadPurchases();
  }

  // ================= STOCK =================
  if (page === "stock") {
    content.innerHTML = `
      <h3 class="mb-3">Stock Report</h3>
      <div class="table-responsive">
      <table class="table table-striped table-hover shadow-sm rounded">
        <thead class="table-dark"><tr><th>Product</th><th>Type</th><th>Qty</th><th>Date & Time</th></tr></thead>
        <tbody id="stockTable"></tbody>
      </table>
      </div>
    `;
    loadStock();
  }

  // ================= REPORTS =================
  if (page === "reports") {
    content.innerHTML = `

    

<div class="row mb-3">

<div class="col-md-4">

<input type="date" id="fromDate">

</div>
<div class="col-md-4">
<input type="date" id="toDate">
</div>
 <div class="col-md-4">
<button class="btn btn-warning" onclick="applyDateFilter()">
  Filter
</button>
</div>

</div>


      <h3 class="mb-4">Reports</h3>
      <div class="row g-4 mb-4">
        <div class="col-md-3"><div class="card text-center shadow-sm p-3 bg-success text-white rounded"><h5>Total Sales</h5><h4 id="rSales">0</h4></div></div>
        <div class="col-md-3"><div class="card text-center shadow-sm p-3 bg-danger text-white rounded"><h5>Total Purchases</h5><h4 id="rPurchases">0</h4></div></div>
        <div class="col-md-3"><div class="card text-center shadow-sm p-3 bg-primary text-white rounded"><h5>Total Products</h5><h4 id="rProducts">0</h4></div></div>
        <div class="col-md-3"><div class="card text-center shadow-sm p-3 bg-warning text-dark rounded"><h5>Total Profit</h5><h4 id="rProfit">0</h4></div></div>
      </div>

      <h5 class="mb-3">Item Wise Profit</h5>
      <div class="table-responsive">
        <table class="table table-bordered table-hover shadow-sm">
          <thead class="table-dark"><tr><th>Product</th><th>Total Sale</th><th>Total Purchase</th><th>Profit</th></tr></thead>
          <tbody id="itemProfitTable"></tbody>
        </table>
      </div>

      <h5 class="mt-4">Daily Summary</h5>
<table class="table table-striped table-hover">
  <thead class="table-dark">
    <tr>
      <th>Date</th>
      <th>Sales</th>
      <th>Purchases</th>
      <th>Profit</th>
    </tr>
  </thead>
  <tbody id="dailyTable"></tbody>
</table>

<h5 class="mt-4">Monthly Summary</h5>
<table class="table table-striped table-hover">
  <thead class="table-dark">
    <tr>
      <th>Month</th>
      <th>Sales</th>
      <th>Purchases</th>
      <th>Profit</th>
    </tr>
  </thead>
  <tbody id="monthlyTable"></tbody>
</table>


      <div class="table-responsive">
        <table class="table table-striped table-hover shadow-sm rounded">
          <thead class="table-dark"><tr><th>Type</th><th>Product</th><th>Qty</th><th>Total</th><th>Date & Time</th></tr></thead>
          <tbody id="reportTable"></tbody>
        </table>
      </div>

      <div class="mb-3">
  <button class="btn btn-danger" onclick="exportPDF()">📄 PDF</button>
  <button class="btn btn-success" onclick="exportExcel()">📊 Excel</button>
  <button class="btn btn-secondary" onclick="printReport()">🖨 Print</button>
</div>

    `;
    loadReports();
    loadItemWiseProfit();
    loadDailySummary();
    loadMonthlySummary();

  }
}

// ================= LOADERS =================
async function loadProducts() {
  const products = await window.electronAPI.getProducts();
  productTable.innerHTML = products.map(p => `
    <tr>
      <td>${p.name}</td>
      <td>${p.category}</td>
      <td>${p.price}</td>
      <td>${p.stock}</td>
      <td>
        <button class="btn btn-warning btn-sm" onclick="editProduct('${p._id}')">Edit</button>
        <button class="btn btn-danger btn-sm" onclick="deleteProduct('${p._id}')">Delete</button>
      </td>
    </tr>
  `).join("");
}

// async function loadSales() {
//   const sales = await window.electronAPI.getSales();
//   salesTable.innerHTML = sales.map(s => `
//     <tr>
//       <td>${s.product?.name}</td>
//       <td>${s.customerName || "Unknown"}</td>
//       <td>${s.qty}</td>
//       <td>${s.total}</td>
//       <td>${formatDateTime(s.date)}</td>
//     </tr>
//   `).join("");
// }

// async function loadSales() {
//   const sales = await window.electronAPI.getSales();
//   salesTable.innerHTML = sales.map(s => `
//     <tr>
//       <td>${s.product?.name || "N/A"}</td>
//       <td>${s.customerName}</td>
//       <td>${s.qty}</td>
//       <td>${s.total}</td>
//       <td>${formatDateTime(s.date)}</td>
//       <td>
//         <button class="btn btn-sm btn-secondary"
//           onclick='printSale("${s._id}")'>🖨</button>

//         <button class="btn btn-sm btn-danger"
//           onclick='deleteSale("${s._id}")'>🗑</button>

//         <button class="btn btn-sm btn-secondary"
//   onclick='showInvoice("${s._id}")'>
//   🧾 Invoice
// </button>






//       </td>
//     </tr>
//   `).join("");
// }


async function loadSales() {
  const sales = await window.electronAPI.getSales();

  salesTable.innerHTML = sales.map(s => `
    <tr>
      <td>${s.invoiceNo}</td>
      <td>${s.customerName}</td>
      <td>${s.grandTotal}</td>
      <td>${formatDateTime(s.date)}</td>
      <td>
        <button class="btn btn-sm btn-secondary"
          onclick='showInvoice("${s._id}")'>🧾</button>

        <button class="btn btn-sm btn-danger"
          onclick='deleteSale("${s._id}")'>🗑</button>
      </td>
    </tr>
  `).join("");
}


// async function loadPurchases() {
//   const purchases = await window.electronAPI.getPurchases();
//   purchaseTable.innerHTML = purchases.map(p => `
//     <tr>
//       <td>${p.product?.name}</td>
//       <td>${p.supplierName || "Unknown"}</td>
//       <td>${p.qty}</td>
//       <td>${p.qty * p.price}</td>
//       <td>${formatDateTime(p.date)}</td>
//     </tr>
//   `).join("");
// }

async function loadPurchases() {
  const purchases = await window.electronAPI.getPurchases();
  purchaseTable.innerHTML = purchases.map(p => `
    <tr>
      <td>${p.product?.name || "N/A"}</td>
      <td>${p.supplierName}</td>
      <td>${p.qty}</td>
      <td>${p.qty * p.price}</td>
      <td>${formatDateTime(p.date)}</td>
      <td>
        <button class="btn btn-sm btn-secondary"
          onclick='printPurchase("${p._id}")'>🖨</button>

        <button class="btn btn-sm btn-danger"
          onclick='deletePurchase("${p._id}")'>🗑</button>
      </td>
    </tr>
  `).join("");
}


async function loadStock() {
  const stock = await window.electronAPI.getStock();
  stockTable.innerHTML = stock.map(s => `
    <tr>
      <td>${s.product?.name}</td>
      <td>${s.type}</td>
      <td>${s.quantity}</td>
     <td>${formatDateTime(s.date)}</td>
    </tr>
  `).join("");
}

// async function loadReports() {
//   const sales = await window.electronAPI.getSales();
//   const purchases = await window.electronAPI.getPurchases();
//   const products = await window.electronAPI.getProducts();

//   const totalSales = sales.reduce((t, s) => t + s.total, 0);
//   const totalPurchases = purchases.reduce((t, p) => t + (p.qty * p.price), 0);
//   const totalProfit = totalSales - totalPurchases;

//   rSales.innerText = totalSales;
//   rPurchases.innerText = totalPurchases;
//   rProducts.innerText = products.length;
//   rProfit.innerText = totalProfit;

//   reportTable.innerHTML = `
//     ${sales.map(s => `
//       <tr>
//         <td>Sale</td>
//         <td>${s.product?.name}</td>
//         <td>${s.qty}</td>
//         <td>${s.total}</td>
//         <td>${formatDateTime(s.date)}</td>
//       </tr>
//     `).join("")}
//     ${purchases.map(p => `
//       <tr>
//         <td>Purchase</td>
//         <td>${p.product?.name}</td>
//         <td>${p.qty}</td>
//         <td>${p.qty * p.price}</td>
//          <td>${formatDateTime(p.date)}</td>
//       </tr>
//     `).join("")}
//   `;
// }

async function loadReports() {
  const sales = await window.electronAPI.getSales();
  const purchases = await window.electronAPI.getPurchases();
  const products = await window.electronAPI.getProducts();

  // ✅ TOTAL SALES (grandTotal use karo)
  const totalSales = sales.reduce(
    (t, s) => t + (s.grandTotal || 0),
    0
  );

  const totalPurchases = purchases.reduce(
    (t, p) => t + (p.qty * p.price),
    0
  );

  const totalProfit = totalSales - totalPurchases;

  rSales.innerText = totalSales;
  rPurchases.innerText = totalPurchases;
  rProducts.innerText = products.length;
  rProfit.innerText = totalProfit;

  // ✅ REPORT TABLE (flatten multi-sale items)
  let rows = [];

  sales.forEach(s => {
    s.items.forEach(i => {
      rows.push(`
        <tr>
          <td>Sale</td>
          <td>${i.product?.name}</td>
          <td>${i.qty}</td>
          <td>${i.total}</td>
          <td>${formatDateTime(s.date)}</td>
        </tr>
      `);
    });
  });

  purchases.forEach(p => {
    rows.push(`
      <tr>
        <td>Purchase</td>
        <td>${p.product?.name}</td>
        <td>${p.qty}</td>
        <td>${p.qty * p.price}</td>
        <td>${formatDateTime(p.date)}</td>
      </tr>
    `);
  });

  reportTable.innerHTML = rows.join("");
}


async function loadDailySummary() {
  const data = await window.electronAPI.getDailySummary();
  dailyTable.innerHTML = data.map(d => `
    <tr>
      <td>${d.date}</td>
      <td>${d.sales}</td>
      <td>${d.purchases}</td>
      <td class="${d.profit >= 0 ? 'text-success' : 'text-danger'} fw-bold">
        ${d.profit}
      </td>
    </tr>
  `).join("");
}

async function loadMonthlySummary() {
  const data = await window.electronAPI.getMonthlySummary();
  monthlyTable.innerHTML = data.map(m => `
    <tr>
      <td>${m.month}</td>
      <td>${m.sales}</td>
      <td>${m.purchases}</td>
      <td class="${m.profit >= 0 ? 'text-success' : 'text-danger'} fw-bold">
        ${m.profit}
      </td>
    </tr>
  `).join("");
}

async function loadDailySalesChart() {
  const data = await window.electronAPI.getDailySalesChart();

  new Chart(dailySalesChart, {
    type: "line",
    data: {
      labels: data.map(d => d._id),
      datasets: [{
        label: "Daily Sales",
        data: data.map(d => d.total),
        borderWidth: 2
      }]
    }
  });
}


async function loadMonthlyProfitChart() {
  const data = await window.electronAPI.getMonthlyProfitChart();

  new Chart(monthlyProfitChart, {
    type: "bar",
    data: {
      labels: data.map(m => m.month),
      datasets: [{
        label: "Monthly Profit",
        data: data.map(m => m.profit)
      }]
    }
  });
}


async function loadCategorySalesChart() {
  const data = await window.electronAPI.getCategorySalesChart();

  new Chart(categorySalesChart, {
    type: "pie",
    data: {
      labels: data.map(c => c._id),
      datasets: [{
        data: data.map(c => c.total)
      }]
    }
  });
}



// ================= MODALS =================
function openProductModal() {
  currentEditProductId = null;
  productForm.reset();
  new bootstrap.Modal(productModal).show();
}

// async function openSaleModal() {
//   saleProduct.innerHTML = "";
//   const products = await window.electronAPI.getProducts();
//   products.forEach(p => saleProduct.innerHTML += `<option value="${p._id}">${p.name}</option>`);
//   new bootstrap.Modal(saleModal).show();

//   saleForm.onsubmit = async e => {
//     e.preventDefault();
//     const customerName = document.getElementById("saleCustomer").value || "Unknown";
//     await window.electronAPI.addSale(saleProduct.value, Number(saleQty.value), customerName);
//     bootstrap.Modal.getInstance(saleModal).hide();
//     saleForm.reset();
//     loadSales();
//   };
// }

async function openSaleModal() {
  document.getElementById("saleItems").innerHTML = "";
  
  addSaleRow();

  new bootstrap.Modal(saleModal).show();

saleForm.onsubmit = async e => {
  e.preventDefault();

  const customerName = saleCustomer.value || "Walk-in";

  const rows = [...document.querySelectorAll("#saleItems tr")];

  const items = rows.map(row => {
    const select = row.querySelector(".product");
    const qtyInput = row.querySelector(".qty");

    if (!select || !select.value) return null;

    const option = select.selectedOptions[0];
    if (!option || !option.dataset.price) return null;

    return {
      productId: select.value,
      qty: Number(qtyInput.value),
      price: Number(option.dataset.price)
    };
  }).filter(Boolean); // ❗ invalid rows remove

  if (!items.length) {
    alert("Please select at least one product");
    return;
  }

  await window.electronAPI.addSale(customerName, items);

  bootstrap.Modal.getInstance(saleModal).hide();
  saleForm.reset();
  loadSales();
};

}


async function openPurchaseModal() {
  purchaseProduct.innerHTML = "";
  const products = await window.electronAPI.getProducts();
  products.forEach(p => purchaseProduct.innerHTML += `<option value="${p._id}">${p.name}</option>`);
  new bootstrap.Modal(purchaseModal).show();

  purchaseForm.onsubmit = async e => {
    e.preventDefault();
    const supplierName = document.getElementById("purchaseVendor").value || "Unknown";
    await window.electronAPI.addPurchase(
      purchaseProduct.value,
      Number(purchaseQty.value),
      Number(purchasePrice.value),
      supplierName
    );
    bootstrap.Modal.getInstance(purchaseModal).hide();
    purchaseForm.reset();
    loadPurchases();
  };
}

// ================= EDIT / DELETE =================
async function editProduct(id) {
  currentEditProductId = id;
  const p = await window.electronAPI.getProduct(id);
  pName.value = p.name;
  pCategory.value = p.category;
  pPrice.value = p.price;
  pStock.value = p.stock;
  new bootstrap.Modal(productModal).show();
}

async function deleteProduct(id) {
  if (confirm("Delete product?")) {
    await window.electronAPI.deleteProduct(id);
    loadProducts();
  }
}

// ================= ITEM WISE PROFIT =================
async function loadItemWiseProfit() {
  const reports = await window.electronAPI.getReports();
  itemProfitTable.innerHTML = reports.itemWise.map(i => `
    <tr>
      <td>${i.name}</td>
      <td>${i.saleAmount}</td>
      <td>${i.purchaseAmount}</td>
      <td>${i.profit}</td>
    </tr>
  `).join("");
}

async function applyDateFilter() {
  const from = document.getElementById("fromDate").value;
  const to = document.getElementById("toDate").value;

  const data = await window.electronAPI.getReportsByDate(from, to);

  const rows = [...data.sales, ...data.purchases];

  reportTable.innerHTML = rows.map(r => `
    <tr>
      <td>${r.type}</td>
      <td>${r.product}</td>
      <td>${r.qty}</td>
      <td>${r.total}</td>
      <td>${new Date(r.date).toLocaleString()}</td>
    </tr>
  `).join("");
}

function exportPDF() {
  const html = document.getElementById("pageContent").innerHTML;
  window.electronAPI.exportPDF(html);
}

function exportExcel() {
  window.electronAPI.exportExcel();
}

function printReport() {
  const html = document.getElementById("pageContent").innerHTML;
  window.electronAPI.printReport(html);
}


function printSale(id) {
  window.electronAPI.printSingleSale(id);
}

function printPurchase(id) {
  window.electronAPI.printSinglePurchase(id);
}

let deleteId = null;
let deleteType = null;

function deleteSale(id) {
  deleteId = id;
  deleteType = "sale";
  document.getElementById("deletePassword").value = "";
  new bootstrap.Modal(document.getElementById("deleteModal")).show();
}

function deletePurchase(id) {
  deleteId = id;
  deleteType = "purchase";
  document.getElementById("deletePassword").value = "";
  new bootstrap.Modal(document.getElementById("deleteModal")).show();
}

async function confirmDeleteWithPassword() {
  const pass = document.getElementById("deletePassword").value;
  if (!pass) {
    alert("Password required");
    return;
  }

  if (deleteType === "sale") {
    await window.electronAPI.deleteSale(deleteId, pass);
    loadSales();
  }

  if (deleteType === "purchase") {
    await window.electronAPI.deletePurchase(deleteId, pass);
    loadPurchases();
  }

  bootstrap.Modal.getInstance(
    document.getElementById("deleteModal")
  ).hide();

  deleteId = null;
  deleteType = null;
}




function printInvoice() {
  const html = document.getElementById("invoice").innerHTML;
  const win = window.open("", "", "width=800,height=600");

  win.document.write(`
    <html>
      <head>
        <title>Invoice</title>
      </head>
      <body>${html}</body>
    </html>
  `);

  win.document.close();
  win.print();
  win.close();
}

// async function showInvoice(saleId) {

//   const sale = await window.electronAPI.getSaleById(saleId);

//   document.getElementById("invoice").style.display = "block";

//   document.getElementById("invNo").innerText = sale.invoiceNo || sale._id;
//   document.getElementById("invDate").innerText =
//     new Date(sale.date).toLocaleString();

//   document.getElementById("invCustomer").innerText =
//     sale.customerName || "Walk-in";

//   document.getElementById("invItems").innerHTML = `
//     <tr>
//       <td>${sale.product.name}</td>
//       <td>${sale.qty}</td>
//       <td>${sale.product.price}</td>
//       <td>${sale.total}</td>
//     </tr>
//   `;

//   document.getElementById("invTotal").innerText = sale.total;
// }

async function showInvoice(saleId) {

  const sale = await window.electronAPI.getSaleById(saleId);

  document.getElementById("invoice").style.display = "block";

  invNo.innerText = sale.invoiceNo;
  invDate.innerText = new Date(sale.date).toLocaleString();
  invCustomer.innerText = sale.customerName;

  invItems.innerHTML = sale.items.map(i => `
    <tr>
      <td>${i.product.name}</td>
      <td>${i.qty}</td>
      <td>${i.price}</td>
      <td>${i.qty * i.price}</td>
    </tr>
  `).join("");

  invTotal.innerText = sale.grandTotal;
}



let productsCache = [];

async function addSaleRow() {
  if (!productsCache.length) {
    productsCache = await window.electronAPI.getProducts();
  }

  const row = document.createElement("tr");

  row.innerHTML = `
    <td>
      <input type="text"
        class="form-control mb-1 product-search"
        placeholder="Search product...">

      <select class="form-control product">
        ${productsCache.map(p => `
          <option value="${p._id}" data-price="${p.price}">
            ${p.name}
          </option>
        `).join("")}
      </select>
    </td>

    <td>
      <input type="number" class="form-control qty" value="1" min="1">
    </td>

    <td>
      <button type="button"
        class="btn btn-danger btn-sm"
        onclick="this.closest('tr').remove()">🗑</button>
    </td>
  `;

  const searchInput = row.querySelector(".product-search");
  const select = row.querySelector(".product");

  select.addEventListener("change", () => {
  searchInput.value =
    select.selectedOptions[0]?.text || "";
});


  searchInput.addEventListener("input", e => {
    const keyword = e.target.value.toLowerCase();

    select.innerHTML = productsCache
      .filter(p => p.name.toLowerCase().includes(keyword))
      .map(p => `
        <option value="${p._id}" data-price="${p.price}">
          ${p.name}
        </option>
      `)
      .join("") || `<option disabled>No product found</option>`;
  });

  document.getElementById("saleItems").appendChild(row);
}

// function filterProducts(keyword) {
//   keyword = keyword.toLowerCase();

//   // ✅ If no rows exist, auto add one
//   if (!document.querySelector(".product")) {
//     addSaleRow();
//   }

//   const filtered = productsCache.filter(p =>
//     p.name.toLowerCase().includes(keyword)
//   );

//   document.querySelectorAll(".product").forEach(select => {
//     const selected = select.value;

//     select.innerHTML = filtered.length
//       ? filtered.map(p =>
//           `<option value="${p._id}" data-price="${p.price}">
//             ${p.name}
//           </option>`
//         ).join("")
//       : `<option disabled>No product found</option>`;

//     if (filtered.some(p => p._id === selected)) {
//       select.value = selected;
//     }
//   });
// }