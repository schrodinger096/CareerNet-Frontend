// CareerNet Worker Portal Logic
document.addEventListener("DOMContentLoaded", async () => {
  const currentUser = await fetchCurrentUser();
  if (!currentUser || currentUser.role !== "WORKER") return;

  const currentPath = window.location.pathname;

  if (currentPath.includes("dashboard.html") && currentPath.includes("/worker/")) {
    await renderDashboardStats();
    await renderRecentRequests();
  }

  if (currentPath.includes("profile.html") && currentPath.includes("/worker/")) {
    await renderProfileForm();
  }

  if (currentPath.includes("booking-requests.html") && currentPath.includes("/worker/")) {
    await renderBookingRequests();
  }

  if (currentPath.includes("completed-jobs.html") && currentPath.includes("/worker/")) {
    await renderCompletedJobs();
  }

  async function getWorkerData() {
    return await fetchCurrentUser(true);
  }

  async function renderDashboardStats() {
    const worker = await getWorkerData();
    const bookings = await fetchBookingsByWorker(currentUser.id);
    const reviews = await fetchReviewsByWorker(currentUser.id);
    const completed = bookings.filter(booking => booking.status === "completed");
    const totalEarnings = completed.reduce((sum, booking) => sum + Number(booking.price || 0), 0);
    const averageRating = reviews.length > 0
      ? (reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviews.length).toFixed(1)
      : Number(worker.rating || 0).toFixed(1);

    document.getElementById("completed-jobs-count").textContent = completed.length;
    document.getElementById("earnings-amount").textContent = "$" + totalEarnings;
    document.getElementById("average-rating").textContent = averageRating;
  }

  async function renderRecentRequests() {
    const container = document.getElementById("recent-requests-list");
    if (!container) return;

    const bookings = (await fetchBookingsByWorker(currentUser.id))
      .filter(booking => booking.status === "pending")
      .slice()
      .reverse()
      .slice(0, 3);

    if (bookings.length === 0) {
      container.innerHTML = `<div class="neo-alert"><p>No pending booking requests.</p></div>`;
      return;
    }

    container.innerHTML = bookings.map(booking => `
      <div class="neo-card" style="margin-bottom: 1rem;">
        <div class="flex-between" style="flex-wrap: wrap; gap: 0.5rem;">
          <div>
            <h4 style="text-transform: none;">Request from ${booking.customerName || "Customer"}</h4>
            <p style="font-size: 0.85rem; font-weight: 500;">${booking.date} at ${booking.time} &bull; ${booking.hours} hrs &bull; $${booking.price || 0}</p>
          </div>
          <div>
            <a href="booking-requests.html" class="neo-btn secondary" style="padding: 0.25rem 0.75rem; font-size: 0.8rem;">Review Request</a>
          </div>
        </div>
      </div>
    `).join("");
  }

  async function renderProfileForm() {
    const nameInput = document.getElementById("profile-name");
    const emailInput = document.getElementById("profile-email");
    const titleInput = document.getElementById("profile-title");
    const rateInput = document.getElementById("profile-rate");
    const cityInput = document.getElementById("profile-city");
    const bioInput = document.getElementById("profile-bio");
    const skillsInput = document.getElementById("profile-skills");
    const profileForm = document.getElementById("profile-form");

    if (!nameInput || !profileForm) return;

    const worker = await getWorkerData();

    nameInput.value = worker.name || "";
    emailInput.value = worker.email || "";
    titleInput.value = worker.title || "";
    rateInput.value = worker.hourlyRate || 0;
    cityInput.value = worker.city || "";
    bioInput.value = worker.bio || "";
    skillsInput.value = Array.isArray(worker.skills) ? worker.skills.join(", ") : "";

    profileForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      const payload = {
        name: nameInput.value.trim(),
        email: worker.email,
        title: titleInput.value.trim(),
        hourlyRate: parseFloat(rateInput.value),
        city: cityInput.value.trim(),
        bio: bioInput.value.trim(),
        skills: skillsInput.value.split(",").map(skill => skill.trim()).filter(Boolean)
      };

      await updateWorker(worker.id, payload);
      await fetchCurrentUser(true);

      document.querySelectorAll(".user-name-placeholder").forEach(element => {
        element.textContent = payload.name;
      });

      alert("Profile updated successfully!");
    });
  }

  async function renderBookingRequests() {
    const listContainer = document.getElementById("requests-list");
    if (!listContainer) return;

    const bookings = (await fetchBookingsByWorker(currentUser.id)).slice().reverse();

    if (bookings.length === 0) {
      listContainer.innerHTML = `<div class="neo-alert"><p>You don't have any bookings yet.</p></div>`;
      return;
    }

    listContainer.innerHTML = bookings.map(booking => {
      let actionsHtml = "";

      if (booking.status === "pending") {
        actionsHtml = `
          <button class="neo-btn success accept-btn" data-id="${booking.id}" style="padding: 0.5rem 1rem;">Accept</button>
          <button class="neo-btn danger reject-btn" data-id="${booking.id}" style="padding: 0.5rem 1rem;">Reject</button>
        `;
      } else if (booking.status === "accepted") {
        actionsHtml = `
          <button class="neo-btn primary complete-btn" data-id="${booking.id}" style="padding: 0.5rem 1rem;">Complete Job</button>
        `;
      }

      return `
        <div class="neo-card request-card" style="margin-bottom: 1.5rem;">
          <div class="request-meta">
            <h3 style="text-transform: none;">Booking from ${booking.customerName || "Customer"}</h3>
            <p style="font-size: 0.9rem; margin-top: 0.25rem;"><em>"${booking.description || ""}"</em></p>
            <ul class="booking-details-list">
              <li><strong>Date:</strong> ${booking.date}</li>
              <li><strong>Time:</strong> ${booking.time}</li>
              <li><strong>Duration:</strong> ${booking.hours} Hours</li>
            </ul>
          </div>
          <div style="text-align: right; display: flex; flex-direction: column; gap: 0.75rem; align-items: flex-end;">
            <span class="neo-badge ${getStatusBadgeClass(booking.status)}">${booking.status}</span>
            <div class="booking-price-tag">$${booking.price || 0}</div>
            <div class="request-actions" style="margin-top: 0.5rem;">${actionsHtml}</div>
          </div>
        </div>
      `;
    }).join("");

    document.querySelectorAll(".accept-btn").forEach(button => {
      button.addEventListener("click", async () => {
        await updateBookingStatus(button.getAttribute("data-id"), "ACCEPTED");
        await renderBookingRequests();
      });
    });

    document.querySelectorAll(".reject-btn").forEach(button => {
      button.addEventListener("click", async () => {
        await updateBookingStatus(button.getAttribute("data-id"), "REJECTED");
        await renderBookingRequests();
      });
    });

    document.querySelectorAll(".complete-btn").forEach(button => {
      button.addEventListener("click", async () => {
        if (!confirm("Are you sure you want to mark this job as completed?")) return;
        await updateBookingStatus(button.getAttribute("data-id"), "COMPLETED");
        await renderBookingRequests();
      });
    });
  }

  async function renderCompletedJobs() {
    const listContainer = document.getElementById("completed-jobs-table-body");
    if (!listContainer) return;

    const bookings = (await fetchBookingsByWorker(currentUser.id))
      .filter(booking => booking.status === "completed")
      .slice()
      .reverse();

    if (bookings.length === 0) {
      listContainer.innerHTML = `<tr><td colspan="5" style="text-align: center;">No completed jobs found.</td></tr>`;
      return;
    }

    listContainer.innerHTML = bookings.map(booking => `
      <tr>
        <td>${booking.customerName || "Customer"}</td>
        <td>${booking.date}</td>
        <td>${booking.hours} hrs</td>
        <td><strong>$${booking.price || 0}</strong></td>
        <td><span class="neo-badge success">Completed</span></td>
      </tr>
    `).join("");
  }

  function getStatusBadgeClass(status) {
    if (status === "accepted") return "primary";
    if (status === "completed") return "success";
    if (status === "rejected" || status === "cancelled") return "accent";
    return "warning";
  }
});
