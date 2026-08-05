# CareerNet Frontend (Neo-Brutalist Edition)

An interactive, premium, and fully responsive web frontend built entirely with HTML, vanilla CSS (no Tailwind), and vanilla JavaScript. The application represents the complete user flows for a local services contractor scheduling portal (e.g. Electricians, Plumbers, Carpenters, HVAC).

---

## 🎨 Design Theme: Neo-Brutalisim
The interface is designed with a premium, state-of-the-art **Neo-Brutalist** aesthetic:
- **High-contrast saturated highlights** (yellow, violet, green, pink).
- **Thick black borders** (`3px solid #000000`).
- **Sharp hard-edged box shadows** (`4px 4px 0px #000000`).
- **Heavy typography** using Google Fonts **Outfit** and **Lexend**.
- Smooth hover animations where buttons and cards offset themselves diagonally (`transform: translate(-3px, -3px)`) and expand their shadows.
Testing    
---

## 🛠️ Tech Stack & Simulated State
The application uses pure frontend components. Business logic (bookings, review submissions, profile changes, and admin approvals) is driven by a client-side database simulation inside `localStorage` (seeded in `js/config.js`):
- **User Authentication & Guarding**: Checked dynamically on page load based on folder structure.
- **Dynamic Workers Marketplace**: Filterable by trade category, text search, sorting by rating/price.
- **Booking Flow**: Estimated prices calculate automatically as hours inputs are adjusted.
- **Worker Dashboards**: Metrics compute gross earnings and active job counts dynamically.
- **Admin Verification Panel**: Admins can verify new worker profile applications and delete review comments.

---


```bash
# Start a simple HTTP server in the root directory
npx http-server ./ -p 5000
```
Then open `http://localhost:5000` in your web browser.
