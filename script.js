const cars = [
  {name:"Maruti Swift",type:"Hatchback",seats:5,rate:1800,icon:"🚗"},
  {name:"Hyundai Creta",type:"SUV",seats:5,rate:2800,icon:"🚙"},
  {name:"Toyota Innova",type:"MUV",seats:7,rate:3500,icon:"🚐"},
  {name:"Honda City",type:"Sedan",seats:5,rate:2600,icon:"🚘"},
  {name:"Mahindra Thar",type:"Off-road SUV",seats:4,rate:4200,icon:"🚙"},
  {name:"BMW 3 Series",type:"Luxury Sedan",seats:5,rate:6500,icon:"🏎️"}
];

const STORAGE_KEY = "easydrive_bookings_v1";
const money = value => "₹" + Number(value || 0).toLocaleString("en-IN");
const getBookings = () => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
};
const saveBookings = bookings => localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));

const carGrid = document.getElementById("carGrid");
const carSelect = document.getElementById("carSelect");
const pickupInput = document.getElementById("pickupDate");
const returnInput = document.getElementById("returnDate");

function renderCars() {
  carGrid.innerHTML = cars.map((car,index) => `
    <article class="car-card">
      <div class="car-visual">${car.icon}</div>
      <div class="car-info">
        <h3>${car.name}</h3>
        <div class="car-meta"><span>${car.type} • ${car.seats} seats</span><span class="price">${money(car.rate)}/day</span></div>
        <button class="small-button" type="button" data-car-index="${index}">Select this car</button>
      </div>
    </article>`).join("");
  carSelect.innerHTML = '<option value="">Choose a car</option>' +
    cars.map(car => `<option value="${car.name}">${car.name} — ${money(car.rate)}/day</option>`).join("");
}
carGrid.addEventListener("click", event => {
  const button = event.target.closest("[data-car-index]");
  if (!button) return;
  carSelect.value = cars[Number(button.dataset.carIndex)].name;
  updateEstimate();
  document.getElementById("booking").scrollIntoView({behavior:"smooth"});
});

function getDuration() {
  if (!pickupInput.value || !returnInput.value) return 0;
  const start = new Date(pickupInput.value + "T00:00:00");
  const end = new Date(returnInput.value + "T00:00:00");
  return Math.round((end - start) / 86400000);
}
function updateEstimate() {
  const car = cars.find(item => item.name === carSelect.value);
  const days = getDuration();
  const amount = car && days > 0 ? car.rate * days : 0;
  document.getElementById("estimatedAmount").textContent = money(amount);
  document.getElementById("durationText").textContent =
    days > 0 ? `${days} rental day(s) × ${car ? money(car.rate) : "₹0"} per day` :
    "Choose a car and a valid return date after pickup.";
}
[carSelect,pickupInput,returnInput].forEach(el => el.addEventListener("change", updateEstimate));

const today = new Date();
const todayLocal = new Date(today.getTime() - today.getTimezoneOffset()*60000).toISOString().slice(0,10);
pickupInput.min = todayLocal;
returnInput.min = todayLocal;
pickupInput.addEventListener("change", () => {
  returnInput.min = pickupInput.value || todayLocal;
  if (returnInput.value && returnInput.value <= pickupInput.value) returnInput.value = "";
  updateEstimate();
});

document.getElementById("bookingForm").addEventListener("submit", event => {
  event.preventDefault();
  const name = document.getElementById("customerName").value.trim();
  const phone = document.getElementById("phone").value.trim();
  const car = cars.find(item => item.name === carSelect.value);
  const days = getDuration();
  if (!car || days < 1) {
    document.getElementById("formMessage").textContent = "Please select a car and a return date after pickup.";
    return;
  }
  const booking = {
    id:"ED" + Date.now().toString().slice(-8),
    name, phone, car:car.name,
    pickup:pickupInput.value, returnDate:returnInput.value,
    days, amount:car.rate*days,
    location:document.getElementById("location").value.trim(),
    payment:"Unpaid",
    createdAt:new Date().toISOString()
  };
  const bookings = getBookings();
  bookings.unshift(booking);
  saveBookings(bookings);
  document.getElementById("formMessage").textContent = `Booking ${booking.id} created. Estimated amount: ${money(booking.amount)}.`;
  event.target.reset();
  returnInput.min = todayLocal;
  updateEstimate();
  renderDashboard();
  renderLogs();
});

function renderDashboard() {
  const bookings = getBookings();
  const total = bookings.reduce((sum,b) => sum + Number(b.amount || 0),0);
  const paid = bookings.filter(b => b.payment === "Paid").reduce((sum,b) => sum + Number(b.amount || 0),0);
  document.getElementById("totalBookings").textContent = bookings.length;
  document.getElementById("totalValue").textContent = money(total);
  document.getElementById("paidAmount").textContent = money(paid);
  document.getElementById("pendingAmount").textContent = money(total-paid);
}

function renderLogs() {
  const query = document.getElementById("searchBookings").value.trim().toLowerCase();
  const bookings = getBookings().filter(b =>
    [b.id,b.name,b.phone,b.car].some(value => String(value || "").toLowerCase().includes(query))
  );
  const body = document.getElementById("bookingTableBody");
  if (!bookings.length) {
    body.innerHTML = `<tr><td colspan="8" class="empty-state">${query ? "No matching bookings found." : "No bookings yet. Create your first booking above."}</td></tr>`;
    return;
  }
  body.innerHTML = bookings.map(b => `
    <tr>
      <td><strong>${escapeHtml(b.id)}</strong></td>
      <td>${escapeHtml(b.name)}<br><span class="muted">${escapeHtml(b.phone)}</span></td>
      <td>${escapeHtml(b.car)}</td>
      <td>${escapeHtml(b.pickup)}<br>to ${escapeHtml(b.returnDate)}</td>
      <td>${b.days}</td>
      <td><strong>${money(b.amount)}</strong></td>
      <td><span class="status ${b.payment === "Paid" ? "paid" : "unpaid"}">${b.payment}</span></td>
      <td><div class="action-group">
        ${b.payment === "Paid" ? "" : `<button class="action-button" data-paid="${b.id}">Mark paid</button>`}
        <button class="action-button delete" data-delete="${b.id}">Delete</button>
      </div></td>
    </tr>`).join("");
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}

document.getElementById("bookingTableBody").addEventListener("click", event => {
  const paidButton = event.target.closest("[data-paid]");
  const deleteButton = event.target.closest("[data-delete]");
  let bookings = getBookings();
  if (paidButton) {
    bookings = bookings.map(b => b.id === paidButton.dataset.paid ? {...b,payment:"Paid"} : b);
    saveBookings(bookings);
  }
  if (deleteButton) {
    if (!confirm("Delete this booking record?")) return;
    bookings = bookings.filter(b => b.id !== deleteButton.dataset.delete);
    saveBookings(bookings);
  }
  renderDashboard();
  renderLogs();
});

document.getElementById("searchBookings").addEventListener("input", renderLogs);
document.getElementById("exportCsv").addEventListener("click", () => {
  const bookings = getBookings();
  if (!bookings.length) { alert("There are no booking logs to export."); return; }
  const columns = ["id","name","phone","car","pickup","returnDate","days","amount","payment","location","createdAt"];
  const csv = [columns.join(","), ...bookings.map(b => columns.map(key => `"${String(b[key] ?? "").replace(/"/g,'""')}"`).join(","))].join("\n");
  const blob = new Blob([csv],{type:"text/csv;charset=utf-8;"});
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = "easydrive-booking-logs.csv"; link.click();
  URL.revokeObjectURL(url);
});

renderCars();
renderDashboard();
renderLogs();
updateEstimate();
