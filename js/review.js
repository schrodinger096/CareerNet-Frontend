// CareerNet Reviews Handler
document.addEventListener("DOMContentLoaded", async () => {
  const currentUser = await fetchCurrentUser();
  if (!currentUser || currentUser.role !== "CUSTOMER") return;

  const reviewForm = document.getElementById("review-form");
  if (!reviewForm) return;

  // Extract bookingId from query parameter
  const urlParams = new URLSearchParams(window.location.search);
  const bookingId = urlParams.get("bookingId");

  if (!bookingId) {
    alert("No booking selected for review. Redirecting to bookings list.");
    window.location.href = "my-bookings.html";
    return;
  }

  let booking = null;

  try {
    booking = await fetchBookingById(bookingId);
  } catch (error) {
    alert(error.message || "Booking record not found. Redirecting to bookings list.");
    window.location.href = "my-bookings.html";
    return;
  }

  if (String(booking.customerId) !== String(currentUser.id)) {
    alert("Booking record not found. Redirecting to bookings list.");
    window.location.href = "my-bookings.html";
    return;
  }

  if (!booking) {
    alert("Booking record not found. Redirecting to bookings list.");
    window.location.href = "my-bookings.html";
    return;
  }

  if (booking.status !== "completed") {
    alert("Reviews can only be filed for completed bookings.");
    window.location.href = "my-bookings.html";
    return;
  }

  // Populate UI targets
  document.getElementById("review-worker-name").textContent = booking.workerName;
  document.getElementById("review-worker-title").textContent = booking.workerTitle;
  document.getElementById("review-booking-desc").textContent = booking.description;

  let selectedRating = 0;
  const stars = document.querySelectorAll(".star-input-container span");

  stars.forEach((star, index) => {
    star.addEventListener("click", () => {
      selectedRating = index + 1;
      highlightStars(selectedRating);
    });

    star.addEventListener("mouseover", () => {
      highlightStars(index + 1);
    });

    star.addEventListener("mouseout", () => {
      highlightStars(selectedRating);
    });
  });

  function highlightStars(rating) {
    stars.forEach((star, idx) => {
      if (idx < rating) {
        star.classList.add("active");
      } else {
        star.classList.remove("active");
      }
    });
  }

  // Handle Review Submission
  reviewForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const comment = document.getElementById("comment").value.trim();

    if (selectedRating === 0) {
      alert("Please select a star rating score.");
      return;
    }

    if (!comment) {
      alert("Please write a text review feedback.");
      return;
    }

    const reviews = await fetchReviewsByWorker(booking.workerId);
    
    // Check duplication
    if (reviews.some(r => r.bookingId === bookingId)) {
      alert("You have already filed a review for this job.");
      window.location.href = "my-bookings.html";
      return;
    }

    const reviewRequest = {
      bookingId: bookingId,
      workerId: booking.workerId,
      customerId: currentUser.id,
      rating: selectedRating,
      comment: comment
    };

    await createReview(reviewRequest);
    // TODO: If backend does not automatically mark a booking as reviewed, expose explicit support for that state.

    alert("Thank you for your feedback! Review published.");
    window.location.href = "my-bookings.html";
  });
});
