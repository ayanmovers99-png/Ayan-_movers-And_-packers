const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

menuToggle.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.textContent = isOpen ? "✕" : "☰";
});

navLinks.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.textContent = "☰";
  });
});

document.getElementById("year").textContent = new Date().getFullYear();

const prices = {
  1: { base: 699, crew: "2 to 3 movers + driver", truck: "3-ton truck" },
  2: { base: 1099, crew: "4 movers + driver", truck: "5-ton truck" },
  3: { base: 1799, crew: "5 movers + driver", truck: "7-ton truck" },
  4: { base: 2399, crew: "6 movers + driver", truck: "10-ton truck" }
};

const formFields = ["homeSize", "packing", "access", "distance", "dismantle", "cleaning"];
const get = id => document.getElementById(id);

function updateEstimate() {
  const home = prices[get("homeSize").value];
  let low = home.base;
  const packing = get("packing").value;
  if (packing === "partial") low += 120;
  if (packing === "full") low += 260;
  if (get("access").value === "stairs") low += 150;
  if (get("distance").value === "near") low += 150;
  if (get("distance").value === "long") low += 350;
  if (get("dismantle").checked) low += 100;
  if (get("cleaning").checked) low += 180;

  const high = Math.round(low * 1.2);
  get("priceRange").textContent = `AED ${low.toLocaleString("en-US")} – ${high.toLocaleString("en-US")}`;
  get("truckInfo").textContent = `${home.crew} · ${home.truck}`;
}

formFields.forEach(id => {
  get(id).addEventListener(id === "dismantle" || id === "cleaning" ? "change" : "change", updateEstimate);
});
updateEstimate();

get("estimateForm").addEventListener("submit", event => {
  event.preventDefault();

  const name = get("customerName").value.trim();
  const phone = get("customerPhone").value.trim();
  const from = get("movingFrom").value.trim();
  const to = get("movingTo").value.trim();

  if (!name || !phone || !from || !to) {
    alert("Please fill in your name, phone number, moving from and moving to.");
    return;
  }

  const message = [
    "Hello Ayan Movers & Packers, I would like a moving quote.",
    "",
    `Name: ${name}`,
    `Phone: ${phone}`,
    `Home size: ${get("homeSize").selectedOptions[0].text}`,
    `Packing: ${get("packing").selectedOptions[0].text}`,
    `Access: ${get("access").selectedOptions[0].text}`,
    `Distance: ${get("distance").selectedOptions[0].text}`,
    `Dismantle and fit: ${get("dismantle").checked ? "Yes" : "No"}`,
    `Move-out cleaning: ${get("cleaning").checked ? "Yes" : "No"}`,
    `Moving from: ${from}`,
    `Moving to: ${to}`,
    `Preferred date: ${get("moveDate").value || "Not specified"}`,
    `Website estimate: ${get("priceRange").textContent}`,
    "",
    "Please contact me to confirm the final price."
  ].join("\n");

  window.open(`https://wa.me/971563312936?text=${encodeURIComponent(message)}`, "_blank", "noopener");
});
