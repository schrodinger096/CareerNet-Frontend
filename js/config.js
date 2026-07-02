// ======================================
// CareerNet Backend Configuration
// ======================================

const BASE_URL = "http://localhost:8089/api";

let currentUserCache = null;

// ======================================
// API Helper
// ======================================

async function apiRequest(endpoint, method = "GET", body = null, auth = true) {
    const headers = {};

    if (body !== null) {
        headers["Content-Type"] = "application/json";
    }

    if (auth) {
        const token = getToken();
        if (token) {
            headers.Authorization = "Bearer " + token;
        }
    }

    const options = {
        method,
        headers
    };

    if (body !== null) {
        options.body = JSON.stringify(body);
    }

    const response = await fetch(BASE_URL + endpoint, options);
    const raw = await response.text();
    let data = null;

    if (raw) {
        try {
            data = JSON.parse(raw);
        } catch {
            data = raw;
        }
    }

    if (!response.ok) {
        const message = typeof data === "string"
            ? data
            : data && data.message
                ? data.message
                : "Something went wrong";
        throw new Error(message);
    }

    return data;
}

// ======================================
// Session Management
// ======================================

function normalizeRole(role) {
    return String(role || "").toUpperCase();
}

function saveSession(token, role) {
    localStorage.setItem("token", token);
    localStorage.setItem("role", normalizeRole(role));
    currentUserCache = null;
}

function getToken() {
    return localStorage.getItem("token");
}

function getRole() {
    return normalizeRole(localStorage.getItem("role"));
}

function getRolePath(role) {
    return normalizeRole(role).toLowerCase();
}

function getDashboardUrl(role) {
    return getRolePath(role) + "/dashboard.html";
}

function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    currentUserCache = null;
    window.location.href = "../login.html";
}

// ======================================
// JWT / User Helpers
// ======================================

function decodeJwtPayload(token) {
    if (!token) return null;

    try {
        const parts = token.split(".");
        if (parts.length < 2) return null;

        const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
        const normalized = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
        const json = atob(normalized);
        return JSON.parse(json);
    } catch {
        return null;
    }
}

function getIdentityFromToken() {
    const payload = decodeJwtPayload(getToken()) || {};
    const subject = payload.sub || payload.username || payload.email || null;
    const email = payload.email || (typeof subject === "string" && subject.includes("@") ? subject : null);
    const id = payload.userId || payload.id || payload.customerId || payload.workerId || null;

    return { payload, subject, email, id };
}

function isSameIdentity(record, identity) {
    if (!record) return false;

    const recordId = record.id != null ? String(record.id) : null;
    const tokenId = identity.id != null ? String(identity.id) : null;
    const recordEmail = record.email ? String(record.email).toLowerCase() : null;
    const tokenEmail = identity.email ? String(identity.email).toLowerCase() : null;
    const tokenSubject = identity.subject ? String(identity.subject).toLowerCase() : null;

    return Boolean(
        (recordId && tokenId && recordId === tokenId) ||
        (recordEmail && tokenEmail && recordEmail === tokenEmail) ||
        (recordEmail && tokenSubject && recordEmail === tokenSubject)
    );
}

function normalizeWorker(worker) {
    return {
        ...worker,
        role: normalizeRole(worker && worker.role ? worker.role : "WORKER"),
        skills: Array.isArray(worker && worker.skills) ? worker.skills : [],
        hourlyRate: Number(worker && worker.hourlyRate ? worker.hourlyRate : 0),
        rating: Number(worker && worker.rating ? worker.rating : 0),
        completedJobs: Number(worker && worker.completedJobs ? worker.completedJobs : 0)
    };
}

function normalizeCustomer(customer) {
    return {
        ...customer,
        role: normalizeRole(customer && customer.role ? customer.role : "CUSTOMER")
    };
}

function normalizeBooking(booking) {
    return {
        ...booking,
        status: String(booking && booking.status ? booking.status : "").toLowerCase()
    };
}

function normalizeReview(review) {
    return {
        ...review,
        rating: Number(review && review.rating ? review.rating : 0)
    };
}

async function fetchCurrentUser(force = false) {
    if (!force && currentUserCache) {
        return currentUserCache;
    }

    const token = getToken();
    const role = getRole();

    if (!token || !role) {
        currentUserCache = null;
        return null;
    }

    const identity = getIdentityFromToken();

    try {
        if (role === "CUSTOMER") {
            if (identity.id) {
                currentUserCache = normalizeCustomer(await apiRequest("/customers/" + encodeURIComponent(identity.id)));
                return currentUserCache;
            }

            const customers = await fetchCustomers();
            currentUserCache = customers.find(customer => isSameIdentity(customer, identity)) || null;
            return currentUserCache;
        }

        if (role === "WORKER") {
            if (identity.id) {
                currentUserCache = normalizeWorker(await apiRequest("/workers/" + encodeURIComponent(identity.id)));
                return currentUserCache;
            }

            const workers = await fetchWorkers();
            currentUserCache = workers.find(worker => isSameIdentity(worker, identity)) || null;
            return currentUserCache;
        }

        if (role === "ADMIN") {
            const users = await fetchAdminUsers();
            const matchedUser = users.find(user => isSameIdentity(user, identity));
            currentUserCache = matchedUser
                ? { ...matchedUser, role: normalizeRole(matchedUser.role || "ADMIN") }
                : {
                    id: identity.id,
                    email: identity.email || identity.subject || "",
                    name: "Admin",
                    role: "ADMIN"
                };
            return currentUserCache;
        }
    } catch (error) {
        console.warn("Unable to hydrate current user from backend:", error);
    }

    currentUserCache = {
        id: identity.id,
        email: identity.email || identity.subject || "",
        name: identity.email ? identity.email.split("@")[0] : role,
        role
    };
    return currentUserCache;
}

// ======================================
// API Wrappers
// ======================================

async function fetchWorkers() {
    const workers = await apiRequest("/workers");
    return Array.isArray(workers) ? workers.map(normalizeWorker) : [];
}

async function fetchWorkerById(workerId) {
    return normalizeWorker(await apiRequest("/workers/" + encodeURIComponent(workerId)));
}

async function fetchWorkersByCategory(category) {
    const workers = await apiRequest("/workers/category/" + encodeURIComponent(category));
    return Array.isArray(workers) ? workers.map(normalizeWorker) : [];
}

async function updateWorker(workerId, payload) {
    currentUserCache = null;
    return normalizeWorker(await apiRequest("/workers/" + encodeURIComponent(workerId), "PUT", payload));
}

async function fetchCustomers() {
    const customers = await apiRequest("/customers");
    return Array.isArray(customers) ? customers.map(normalizeCustomer) : [];
}

async function fetchCustomerById(customerId) {
    return normalizeCustomer(await apiRequest("/customers/" + encodeURIComponent(customerId)));
}

async function updateCustomer(customerId, payload) {
    currentUserCache = null;
    return normalizeCustomer(await apiRequest("/customers/" + encodeURIComponent(customerId), "PUT", payload));
}

async function fetchBookings() {
    const bookings = await apiRequest("/bookings");
    return Array.isArray(bookings) ? bookings.map(normalizeBooking) : [];
}

async function fetchBookingById(bookingId) {
    return normalizeBooking(await apiRequest("/bookings/" + encodeURIComponent(bookingId)));
}

async function fetchBookingsByCustomer(customerId) {
    const bookings = await apiRequest("/bookings/customer/" + encodeURIComponent(customerId));
    return Array.isArray(bookings) ? bookings.map(normalizeBooking) : [];
}

async function fetchBookingsByWorker(workerId) {
    const bookings = await apiRequest("/bookings/worker/" + encodeURIComponent(workerId));
    return Array.isArray(bookings) ? bookings.map(normalizeBooking) : [];
}

async function createBooking(payload) {
    return normalizeBooking(await apiRequest("/bookings", "POST", payload));
}

async function updateBookingStatus(bookingId, status) {
    return normalizeBooking(
        await apiRequest(
            "/bookings/" + encodeURIComponent(bookingId) + "/status?status=" + encodeURIComponent(String(status || "").toUpperCase()),
            "PUT"
        )
    );
}

async function cancelBooking(bookingId) {
    return await apiRequest("/bookings/" + encodeURIComponent(bookingId) + "/cancel", "PUT");
}

async function createReview(payload) {
    return normalizeReview(await apiRequest("/reviews", "POST", payload));
}

async function fetchReviewsByWorker(workerId) {
    const reviews = await apiRequest("/reviews/worker/" + encodeURIComponent(workerId));
    return Array.isArray(reviews) ? reviews.map(normalizeReview) : [];
}

async function fetchAdminDashboard() {
    return await apiRequest("/admin/dashboard");
}

async function fetchAdminUsers() {
    const users = await apiRequest("/admin/users");
    return Array.isArray(users) ? users.map(user => ({ ...user, role: normalizeRole(user.role) })) : [];
}

async function fetchAdminCustomers() {
    const customers = await apiRequest("/admin/customers");
    return Array.isArray(customers) ? customers.map(normalizeCustomer) : [];
}

async function fetchAdminWorkers() {
    const workers = await apiRequest("/admin/workers");
    return Array.isArray(workers) ? workers.map(normalizeWorker) : [];
}

async function fetchAdminBookings() {
    const bookings = await apiRequest("/admin/bookings");
    return Array.isArray(bookings) ? bookings.map(normalizeBooking) : [];
}

async function fetchAdminReviews() {
    const reviews = await apiRequest("/admin/reviews");
    return Array.isArray(reviews) ? reviews.map(normalizeReview) : [];
}

async function deleteAdminUser(userId) {
    return await apiRequest("/admin/users/" + encodeURIComponent(userId), "DELETE");
}

async function deleteAdminCustomer(customerId) {
    return await apiRequest("/admin/customers/" + encodeURIComponent(customerId), "DELETE");
}

async function deleteAdminWorker(workerId) {
    return await apiRequest("/admin/workers/" + encodeURIComponent(workerId), "DELETE");
}

async function deleteAdminBooking(bookingId) {
    return await apiRequest("/admin/bookings/" + encodeURIComponent(bookingId), "DELETE");
}

async function deleteAdminReview(reviewId) {
    return await apiRequest("/admin/reviews/" + encodeURIComponent(reviewId), "DELETE");
}