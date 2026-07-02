// CareerNet Booking Handler
document.addEventListener("DOMContentLoaded", async () => {
  const currentUser = await fetchCurrentUser();
  if (!currentUser || currentUser.role !== "CUSTOMER") return;

  const bookingForm = document.getElementById("booking-form");
  if (!bookingForm) return;

  // Extract workerId from query params
  const urlParams = new URLSearchParams(window.location.search);
  const workerId = urlParams.get("workerId");

  if (!workerId) {
    alert("No worker selected. Redirecting to workers list.");
    window.location.href = "workers.html";
    return;
  }

  // Load worker data
  let worker = null;

  try {
    worker = await fetchWorkerById(workerId);
  } catch (error) {
    alert(error.message || "Worker profile not found. Redirecting to workers list.");
    window.location.href = "workers.html";
    return;
  }

  if (!worker) {
    alert("Worker profile not found. Redirecting to workers list.");
    window.location.href = "workers.html";
    return;
  }

  // Populate UI with worker info
  document.getElementById("target-worker-name").textContent = worker.name;
  document.getElementById("target-worker-title").textContent = worker.title;
  document.getElementById("target-worker-rate").textContent = worker.hourlyRate;
  document.getElementById("target-worker-avatar").src = worker.profilePic || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop";

  const hoursInput = document.getElementById("hours");
  const priceDisplay = document.getElementById("estimated-price");

  function calculatePrice() {
    const hours = parseInt(hoursInput.value) || 0;
    const total = hours * worker.hourlyRate;
    priceDisplay.textContent = "$" + total;
  }

  if (hoursInput) {
    hoursInput.addEventListener("input", calculatePrice);
    calculatePrice(); // initial run
  }

  // Handle Submit Booking
  bookingForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const date = document.getElementById("date").value;
    const time = document.getElementById("time").value;
    const hours = parseInt(hoursInput.value);
    const description = document.getElementById("description").value.trim();

    if (!date || !time || isNaN(hours) || !description) {
      alert("All fields are required.");
      return;
    }

    const price = hours * worker.hourlyRate;
    const bookingRequest = {
      customerId: currentUser.id,
      workerId: worker.id,
      date,
      time,
      hours,
      price,
      description
    };

    await createBooking(bookingRequest);

    alert("Booking requested successfully! You can track the status on 'My Bookings'.");
    window.location.href = "my-bookings.html";
  });
});
