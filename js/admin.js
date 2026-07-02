// CareerNet Admin Portal Logic
document.addEventListener("DOMContentLoaded", async () => {
  const currentUser = await fetchCurrentUser();
  if (!currentUser || currentUser.role !== "ADMIN") return;

  const currentPath = window.location.pathname;

  if (currentPath.includes("dashboard.html") && currentPath.includes("/admin/")) {
    await renderDashboardStats();
    await renderRecentBookings();
    await renderPendingApprovals();
  }

  if (currentPath.includes("users.html") && currentPath.includes("/admin/")) {
    await renderAllUsers();
  }

  if (currentPath.includes("customers.html") && currentPath.includes("/admin/")) {
    await renderCustomersTable();
  }

  if (currentPath.includes("workers.html") && currentPath.includes("/admin/")) {
    await renderWorkersList();
  }

  if (currentPath.includes("bookings.html") && currentPath.includes("/admin/")) {
    await renderBookingsList();
  }

  if (currentPath.includes("reviews.html") && currentPath.includes("/admin/")) {
    await renderReviewsModeration();
  }

  async function renderDashboardStats() {
    const dashboard = await fetchAdminDashboard();

    document.getElementById("total-users-count").textContent =
      dashboard.totalUsersCount ?? dashboard.totalUsers ?? dashboard.usersCount ?? 0;
    document.getElementById("total-bookings-count").textContent =
      dashboard.totalBookingsCount ?? dashboard.totalBookings ?? dashboard.bookingsCount ?? 0;
    document.getElementById("gross-volume").textContent =
      "$" + (dashboard.grossVolume ?? dashboard.totalRevenue ?? 0);
    document.getElementById("pending-approvals-count").textContent =
      dashboard.pendingApprovalsCount ?? dashboard.pendingWorkers ?? 0;
  }

  async function renderRecentBookings() {
    const listContainer = document.getElementById("recent-bookings-list");
    if (!listContainer) return;

    const bookings = (await fetchAdminBookings()).slice().reverse().slice(0, 5);

    if (bookings.length === 0) {
      listContainer.innerHTML = `<tr><td colspan="5">No bookings placed on the platform yet.</td></tr>`;
      return;
    }

    listContainer.innerHTML = bookings.map(booking => `
      <tr>
        <td>${booking.id}</td>
        <td>${booking.customerName || "Customer"}</td>
        <td>${booking.workerName || "Worker"}</td>
        <td>$${booking.price || 0}</td>
        <td><span class="neo-badge ${getStatusBadgeClass(booking.status)}">${booking.status}</span></td>
      </tr>
    `).join("");
  }

  async function renderPendingApprovals() {
    const listContainer = document.getElementById("pending-approvals-list");
    if (!listContainer) return;

    const workers = (await fetchAdminWorkers()).filter(worker => worker.approved === false);

    if (workers.length === 0) {
      listContainer.innerHTML = `<div class="neo-alert success"><p>All worker profiles verified and active!</p></div>`;
      return;
    }

    listContainer.innerHTML = workers.map(worker => `
      <div class="neo-card moderation-card">
        <div>
          <h4 style="text-transform: none;">${worker.name}</h4>
          <p style="font-size: 0.85rem; font-weight: 500;">Role Applied: <strong>${worker.title || ""}</strong> &bull; City: ${worker.city || ""}</p>
          <p style="font-size: 0.85rem; margin-top: 0.25rem;">Rate requested: $${worker.hourlyRate || 0}/hr &bull; Bio: ${worker.bio || ""}</p>
        </div>
        <div class="request-actions">
          <button class="neo-btn success approve-worker-btn" data-id="${worker.id}" style="padding: 0.5rem 1rem;">Approve</button>
          <button class="neo-btn danger reject-worker-btn" data-id="${worker.id}" style="padding: 0.5rem 1rem;">Reject</button>
        </div>
      </div>
    `).join("");

    document.querySelectorAll(".approve-worker-btn").forEach(button => {
      button.addEventListener("click", async () => {
        await approveWorker(button.getAttribute("data-id"));
      });
    });

    document.querySelectorAll(".reject-worker-btn").forEach(button => {
      button.addEventListener("click", async () => {
        await rejectWorker(button.getAttribute("data-id"));
      });
    });
  }

  async function approveWorker(workerId) {
    const worker = await fetchWorkerById(workerId);
    const payload = {
      name: worker.name,
      email: worker.email,
      title: worker.title,
      hourlyRate: worker.hourlyRate,
      city: worker.city,
      bio: worker.bio,
      skills: worker.skills,
      approved: true,
      availability: worker.availability
    };

    await updateWorker(workerId, payload);
    alert((worker.name || "Worker") + " approved successfully!");

    if (currentPath.includes("dashboard.html")) {
      await renderDashboardStats();
      await renderPendingApprovals();
    } else if (currentPath.includes("workers.html")) {
      await renderWorkersList();
    }
  }

  async function rejectWorker(workerId) {
    if (!confirm("Are you sure you want to reject and delete this application?")) return;

    await deleteAdminWorker(workerId);
    alert("Worker application rejected and removed.");

    if (currentPath.includes("dashboard.html")) {
      await renderDashboardStats();
      await renderPendingApprovals();
    } else if (currentPath.includes("workers.html")) {
      await renderWorkersList();
    }
  }

  async function renderAllUsers() {
    const tableBody = document.getElementById("users-table-body");
    if (!tableBody) return;

    const users = await fetchAdminUsers();

    if (users.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="5" style="text-align: center;">No users found.</td></tr>`;
      return;
    }

    tableBody.innerHTML = users.map(user => {
      const isPendingWorker = normalizeRole(user.role) === "WORKER" && user.approved === false;
      return `
        <tr>
          <td>${user.id}</td>
          <td>${user.name || ""}</td>
          <td>${user.email || ""}</td>
          <td><span class="neo-badge primary">${normalizeRole(user.role)}</span></td>
          <td><span class="neo-badge ${isPendingWorker ? "warning" : "success"}">${isPendingWorker ? "Pending" : "Active"}</span></td>
        </tr>
      `;
    }).join("");
  }

  async function renderCustomersTable() {
    const tableBody = document.getElementById("customers-table-body");
    if (!tableBody) return;

    const customers = await fetchAdminCustomers();

    if (customers.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="5" style="text-align: center;">No customers registered on CareerNet.</td></tr>`;
      return;
    }

    tableBody.innerHTML = customers.map(customer => `
      <tr>
        <td>${customer.id}</td>
        <td><img class="table-avatar" src="${customer.profilePic || ""}" alt="">${customer.name || ""}</td>
        <td>${customer.email || ""}</td>
        <td>${customer.city || ""}</td>
        <td>${customer.phone || "N/A"}</td>
      </tr>
    `).join("");
  }

  async function renderWorkersList() {
    await renderPendingApprovals();

    const tableBody = document.getElementById("workers-table-body");
    if (!tableBody) return;

    const workers = (await fetchAdminWorkers()).filter(worker => worker.approved !== false);

    if (workers.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="6" style="text-align: center;">No approved workers active yet.</td></tr>`;
      return;
    }

    tableBody.innerHTML = workers.map(worker => `
      <tr>
        <td>${worker.id}</td>
        <td><img class="table-avatar" src="${worker.profilePic || ""}" alt="">${worker.name}</td>
        <td>${worker.title || ""}</td>
        <td>$${worker.hourlyRate || 0}/hr</td>
        <td>${worker.city || ""}</td>
        <td><span class="neo-badge success">Active</span></td>
      </tr>
    `).join("");
  }

  async function renderBookingsList() {
    const tableBody = document.getElementById("bookings-table-body");
    if (!tableBody) return;

    const bookings = (await fetchAdminBookings()).slice().reverse();

    if (bookings.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="7" style="text-align: center;">No bookings placed yet.</td></tr>`;
      return;
    }

    tableBody.innerHTML = bookings.map(booking => `
      <tr>
        <td>${booking.id}</td>
        <td>${booking.customerName || "Customer"}</td>
        <td>${booking.workerName || "Worker"}</td>
        <td>${booking.date}</td>
        <td>${booking.hours} hrs</td>
        <td><strong>$${booking.price || 0}</strong></td>
        <td><span class="neo-badge ${getStatusBadgeClass(booking.status)}">${booking.status}</span></td>
      </tr>
    `).join("");
  }

  async function renderReviewsModeration() {
    const container = document.getElementById("reviews-moderation-list");
    if (!container) return;

    const reviews = (await fetchAdminReviews()).slice().reverse();

    if (reviews.length === 0) {
      container.innerHTML = `<div class="neo-alert info"><p>No user reviews to moderate yet.</p></div>`;
      return;
    }

    const workers = await fetchAdminWorkers();
    const workerMap = new Map(workers.map(worker => [String(worker.id), worker]));

    container.innerHTML = reviews.map(review => {
      const worker = workerMap.get(String(review.workerId));
      return `
        <div class="neo-card moderation-card">
          <div>
            <div class="flex-gap-1">
              <strong>${review.customerName || "Customer"}</strong>
              <span style="font-size: 0.85rem; color: #555;">reviewed</span>
              <strong>${worker ? worker.name : "Worker"}</strong>
              <div class="rating-stars">${getStarsHtml(review.rating)}</div>
            </div>
            <p style="font-style: italic; margin-top: 0.5rem; font-weight: 500;">"${review.comment || ""}"</p>
            <span style="font-size: 0.75rem; color: #666;">Date: ${review.date || ""}</span>
          </div>
          <div>
            <button class="neo-btn danger delete-review-btn" data-id="${review.id}" style="padding: 0.5rem 1rem;">Delete</button>
          </div>
        </div>
      `;
    }).join("");

    document.querySelectorAll(".delete-review-btn").forEach(button => {
      button.addEventListener("click", async () => {
        if (!confirm("Are you sure you want to delete this review?")) return;
        await deleteAdminReview(button.getAttribute("data-id"));
        await renderReviewsModeration();
      });
    });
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
