// CareerNet Customer Portal Logic
document.addEventListener("DOMContentLoaded", async () => {
  const currentUser = await fetchCurrentUser();
  if (!currentUser || currentUser.role !== "CUSTOMER") return;

  const currentPath = window.location.pathname;

  if (currentPath.includes("dashboard.html") && currentPath.includes("/customer/")) {
    await renderDashboardStats();
    await renderRecentBookings();
    await renderRecommendedWorkers();
  }

  if (currentPath.includes("profile.html") && currentPath.includes("/customer/")) {
    await renderProfileForm();
  }

  if (currentPath.includes("workers.html") && currentPath.includes("/customer/")) {
    await renderWorkersDirectory();
  }

  if (currentPath.includes("my-bookings.html") && currentPath.includes("/customer/")) {
    await renderMyBookings();
  }

  if (currentPath.includes("reviews.html") && currentPath.includes("/customer/") && !new URLSearchParams(window.location.search).get("bookingId")) {
    await renderCustomerReviews();
  }

  async function renderDashboardStats() {
    const bookings = await fetchBookingsByCustomer(currentUser.id);
    const activeBookings = bookings.filter(booking => booking.status === "pending" || booking.status === "accepted");
    const completedBookings = bookings.filter(booking => booking.status === "completed");

    document.getElementById("total-bookings-count").textContent = bookings.length;
    document.getElementById("active-bookings-count").textContent = activeBookings.length;
    document.getElementById("completed-bookings-count").textContent = completedBookings.length;
  }

  async function renderRecentBookings() {
    const recentContainer = document.getElementById("recent-bookings-list");
    if (!recentContainer) return;

    const bookings = await fetchBookingsByCustomer(currentUser.id);

    if (bookings.length === 0) {
      recentContainer.innerHTML = `<div class="neo-alert"><p>No bookings placed yet.</p></div>`;
      return;
    }

    const sorted = [...bookings].reverse().slice(0, 3);
    recentContainer.innerHTML = sorted.map(booking => `
      <div class="neo-card" style="margin-bottom: 1rem;">
        <div class="flex-between" style="flex-wrap: wrap; gap: 0.5rem;">
          <div>
            <h4 style="text-transform: none;">Booking with ${booking.workerName || "Worker"}</h4>
            <p style="font-size: 0.85rem; font-weight: 500;">${booking.date} at ${booking.time} &bull; ${booking.hours} hrs</p>
          </div>
          <div>
            <span class="neo-badge ${getStatusBadgeClass(booking.status)}">${booking.status}</span>
          </div>
        </div>
      </div>
    `).join("");
  }

  async function renderRecommendedWorkers() {
    const recContainer = document.getElementById("recommended-workers-list");
    if (!recContainer) return;

    const workers = (await fetchWorkers())
      .filter(worker => worker.approved !== false)
      .filter(worker => !worker.availability || worker.availability === "Available")
      .sort((left, right) => right.rating - left.rating)
      .slice(0, 3);

    if (workers.length === 0) {
      recContainer.innerHTML = `<p>No available workers found.</p>`;
      return;
    }

    recContainer.innerHTML = workers.map(worker => `
      <div class="neo-card worker-card">
        <div class="worker-card-header">
          <img class="worker-avatar" src="${worker.profilePic || ""}" alt="${worker.name}">
          <div class="worker-meta">
            <h3>${worker.name}</h3>
            <p>${worker.title || ""}</p>
          </div>
        </div>
        <div style="margin-bottom: 1rem;">
          <div class="rating-stars">${getStarsHtml(worker.rating)} (${worker.rating || 0})</div>
        </div>
        <div class="worker-skills" style="margin-bottom: 1rem;">
          ${worker.skills.slice(0, 2).map(skill => `<span class="neo-badge">${skill}</span>`).join(" ")}
        </div>
        <a href="booking.html?workerId=${worker.id}" class="neo-btn secondary" style="width: 100%; margin-top: auto;">Hire $${worker.hourlyRate}/hr</a>
      </div>
    `).join("");
  }

  async function renderProfileForm() {
    const nameInput = document.getElementById("profile-name");
    const emailInput = document.getElementById("profile-email");
    const phoneInput = document.getElementById("profile-phone");
    const cityInput = document.getElementById("profile-city");
    const profileForm = document.getElementById("profile-form");

    if (!nameInput || !profileForm) return;

    const freshCustomer = await fetchCurrentUser(true);

    nameInput.value = freshCustomer.name || "";
    emailInput.value = freshCustomer.email || "";
    phoneInput.value = freshCustomer.phone || "";
    cityInput.value = freshCustomer.city || "";

    profileForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      const payload = {
        name: nameInput.value.trim(),
        email: freshCustomer.email,
        phone: phoneInput.value.trim(),
        city: cityInput.value.trim()
      };

      await updateCustomer(freshCustomer.id, payload);
      await fetchCurrentUser(true);

      document.querySelectorAll(".user-name-placeholder").forEach(element => {
        element.textContent = payload.name;
      });

      alert("Profile updated successfully!");
    });
  }

  async function renderWorkersDirectory() {
    const searchInput = document.getElementById("search-worker");
    const categorySelect = document.getElementById("filter-category");
    const sortSelect = document.getElementById("sort-workers");
    const listContainer = document.getElementById("workers-list");

    if (!listContainer) return;

    let allWorkers = await fetchWorkers();
    allWorkers = allWorkers.filter(worker => worker.approved !== false);

    async function loadList() {
      let workers = [...allWorkers];
      const query = searchInput ? searchInput.value.toLowerCase().trim() : "";

      if (query) {
        workers = workers.filter(worker =>
          worker.name.toLowerCase().includes(query) ||
          String(worker.title || "").toLowerCase().includes(query) ||
          worker.skills.some(skill => skill.toLowerCase().includes(query))
        );
      }

      const category = categorySelect ? categorySelect.value : "";
      if (category) {
        workers = workers.filter(worker => String(worker.title || "").toLowerCase().includes(category.toLowerCase()));
      }

      const sortBy = sortSelect ? sortSelect.value : "";
      if (sortBy === "rating") {
        workers.sort((left, right) => right.rating - left.rating);
      } else if (sortBy === "price-asc") {
        workers.sort((left, right) => left.hourlyRate - right.hourlyRate);
      } else if (sortBy === "price-desc") {
        workers.sort((left, right) => right.hourlyRate - left.hourlyRate);
      }

      if (workers.length === 0) {
        listContainer.innerHTML = `<div class="neo-alert"><p>No workers match your filters.</p></div>`;
        return;
      }

      listContainer.innerHTML = workers.map(worker => `
        <div class="neo-card worker-card">
          <div class="worker-card-header">
            <img class="worker-avatar" src="${worker.profilePic || ""}" alt="${worker.name}">
            <div class="worker-meta">
              <h3 style="text-transform: none;">${worker.name}</h3>
              <p>${worker.title || ""}</p>
            </div>
          </div>
          <div style="margin-bottom: 0.75rem;">
            <span class="neo-badge ${worker.availability === "Unavailable" ? "warning" : "success"}">${worker.availability || "Available"}</span>
          </div>
          <div style="margin-bottom: 1rem;">
            <div class="rating-stars">${getStarsHtml(worker.rating)} (${worker.rating || 0})</div>
          </div>
          <p style="font-size: 0.9rem; margin-bottom: 1.25rem; font-weight: 500; height: 60px; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical;">
            ${worker.bio || ""}
          </p>
          <div class="worker-skills" style="margin-bottom: 1.5rem;">
            ${worker.skills.map(skill => `<span class="neo-badge">${skill}</span>`).join(" ")}
          </div>
          <div class="worker-rate" style="margin-top: auto;">
            <div>$${worker.hourlyRate}/hr</div>
            <div style="display: flex; gap: 0.5rem;">
              <button class="neo-btn outline view-details-btn" data-id="${worker.id}" style="padding: 0.5rem 1rem;">Details</button>
              <a href="booking.html?workerId=${worker.id}" class="neo-btn secondary" style="padding: 0.5rem 1rem;">Book</a>
            </div>
          </div>
        </div>
      `).join("");

      document.querySelectorAll(".view-details-btn").forEach(button => {
        button.addEventListener("click", async () => {
          await showWorkerModal(button.getAttribute("data-id"));
        });
      });
    }

    if (searchInput) searchInput.addEventListener("input", loadList);
    if (categorySelect) categorySelect.addEventListener("change", loadList);
    if (sortSelect) sortSelect.addEventListener("change", loadList);

    await loadList();
  }

  async function showWorkerModal(workerId) {
    const backdrop = document.getElementById("worker-modal-backdrop");
    if (!backdrop) return;

    const worker = await fetchWorkerById(workerId);
    const reviews = await fetchReviewsByWorker(workerId);

    document.getElementById("modal-worker-name").textContent = worker.name;
    document.getElementById("modal-worker-title").textContent = worker.title || "";
    document.getElementById("modal-worker-avatar").src = worker.profilePic || "";
    document.getElementById("modal-worker-rating").innerHTML = `${getStarsHtml(worker.rating)} (${worker.rating || 0} &bull; ${worker.completedJobs || 0} completed)`;
    document.getElementById("modal-worker-rate").textContent = `$${worker.hourlyRate}/hour`;
    document.getElementById("modal-worker-bio").textContent = worker.bio || "";
    document.getElementById("modal-book-btn").href = `booking.html?workerId=${worker.id}`;
    document.getElementById("modal-worker-skills").innerHTML = worker.skills.map(skill => `<span class="neo-badge">${skill}</span>`).join(" ");

    const reviewsEl = document.getElementById("modal-worker-reviews");
    if (reviews.length === 0) {
      reviewsEl.innerHTML = `<p style="font-size: 0.9rem; font-style: italic;">No reviews posted yet for ${worker.name}.</p>`;
    } else {
      reviewsEl.innerHTML = reviews.map(review => `
        <div style="border-bottom: 1px solid #ccc; padding-bottom: 0.75rem; margin-bottom: 0.75rem;">
          <div class="flex-between">
            <strong>${review.customerName || "Customer"}</strong>
            <div class="rating-stars">${getStarsHtml(review.rating)}</div>
          </div>
          <p style="font-size: 0.85rem; margin-top: 0.25rem; font-weight: 500;">"${review.comment || ""}"</p>
          <span style="font-size: 0.75rem; color: #666;">${review.date || ""}</span>
        </div>
      `).join("");
    }

    backdrop.classList.add("active");

    const closeBtn = document.getElementById("modal-close-btn");
    closeBtn.onclick = () => {
      backdrop.classList.remove("active");
    };
    backdrop.onclick = (event) => {
      if (event.target === backdrop) {
        backdrop.classList.remove("active");
      }
    };
  }

  async function renderMyBookings() {
    const listContainer = document.getElementById("bookings-list");
    if (!listContainer) return;

    const bookings = await fetchBookingsByCustomer(currentUser.id);

    if (bookings.length === 0) {
      listContainer.innerHTML = `<div class="neo-alert"><p>No bookings placed yet. Visit <a href="workers.html">Hire Workers</a> to get started!</p></div>`;
      return;
    }

    const reviewsByBookingId = {};
    const completedBookings = bookings.filter(booking => booking.status === "completed");
    const uniqueWorkerIds = [...new Set(completedBookings.map(booking => booking.workerId).filter(Boolean))];

    for (const workerId of uniqueWorkerIds) {
      const reviews = await fetchReviewsByWorker(workerId);
      reviews.forEach(review => {
        if (review.bookingId) {
          reviewsByBookingId[String(review.bookingId)] = review;
        }
      });
    }

    listContainer.innerHTML = [...bookings].reverse().map(booking => {
      let actionsHtml = "";

      if (booking.status === "pending") {
        actionsHtml = `<button class="neo-btn danger cancel-booking-btn" data-id="${booking.id}" style="padding: 0.5rem 1rem;">Cancel</button>`;
      } else if (booking.status === "completed") {
        if (!reviewsByBookingId[String(booking.id)]) {
          actionsHtml = `<a href="reviews.html?bookingId=${booking.id}" class="neo-btn success" style="padding: 0.5rem 1rem;">Write Review</a>`;
        } else {
          actionsHtml = `<span class="neo-badge success">Reviewed</span>`;
        }
      }

      return `
        <div class="neo-card booking-card">
          <div class="booking-info">
            <h3 style="text-transform: none;">Booking with ${booking.workerName || "Worker"}</h3>
            <p style="font-size: 0.95rem; font-weight: 600;">Service: ${booking.workerTitle || ""}</p>
            <p style="font-size: 0.9rem; margin-top: 0.5rem;"><em>"${booking.description || ""}"</em></p>
            <ul class="booking-details-list">
              <li><strong>Date:</strong> ${booking.date}</li>
              <li><strong>Time:</strong> ${booking.time}</li>
              <li><strong>Duration:</strong> ${booking.hours} Hours</li>
            </ul>
          </div>
          <div style="text-align: right; display: flex; flex-direction: column; gap: 0.75rem; align-items: flex-end;">
            <span class="neo-badge ${getStatusBadgeClass(booking.status)}">${booking.status}</span>
            <div class="booking-price-tag">$${booking.price || 0}</div>
            <div class="booking-actions">${actionsHtml}</div>
          </div>
        </div>
      `;
    }).join("");

    document.querySelectorAll(".cancel-booking-btn").forEach(button => {
      button.addEventListener("click", async () => {
        const bookingId = button.getAttribute("data-id");
        if (!confirm("Are you sure you want to cancel this pending booking?")) return;

        await cancelBooking(bookingId);
        await renderMyBookings();
      });
    });
  }

  async function renderCustomerReviews() {
    const listContainer = document.getElementById("reviews-list");
    if (!listContainer) return;

    const bookings = await fetchBookingsByCustomer(currentUser.id);
    const workerIds = [...new Set(bookings.map(booking => booking.workerId).filter(Boolean))];
    const reviews = [];

    for (const workerId of workerIds) {
      const workerReviews = await fetchReviewsByWorker(workerId);
      reviews.push(...workerReviews.filter(review => String(review.customerId) === String(currentUser.id)));
    }

    if (reviews.length === 0) {
      listContainer.innerHTML = `<div class="neo-alert"><p>You haven't submitted any reviews yet.</p></div>`;
      return;
    }

    const workers = await fetchWorkers();
    const workerMap = new Map(workers.map(worker => [String(worker.id), worker]));

    listContainer.innerHTML = [...reviews].reverse().map(review => {
      const worker = workerMap.get(String(review.workerId));
      return `
        <div class="neo-card" style="margin-bottom: 1.5rem;">
          <div class="flex-between" style="margin-bottom: 0.5rem; flex-wrap: wrap;">
            <h4 style="text-transform: none;">Review for ${worker ? worker.name : "Worker"}</h4>
            <div class="rating-stars">${getStarsHtml(review.rating)}</div>
          </div>
          <p style="font-style: italic; font-weight: 500; margin-bottom: 0.5rem;">"${review.comment || ""}"</p>
          <span style="font-size: 0.8rem; color: #666;">Date: ${review.date || ""}</span>
        </div>
      `;
    }).join("");
  }

  function getStarsHtml(rating) {
    let starsHtml = "";
    const rounded = Math.round(Number(rating || 0));
    for (let i = 1; i <= 5; i += 1) {
      starsHtml += i <= rounded ? `<span>&#9733;</span>` : `<span class="empty">&#9734;</span>`;
    }
    return starsHtml;
  }

  function getStatusBadgeClass(status) {
    if (status === "accepted") return "primary";
    if (status === "completed") return "success";
    if (status === "rejected" || status === "cancelled") return "accent";
    return "warning";
  }
});
