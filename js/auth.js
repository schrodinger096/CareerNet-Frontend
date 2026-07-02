// CareerNet Route Guarding & Authentication Utilities
(function() {
  const token = getToken();
  const role = getRole();
  const path = window.location.pathname;
  
  // Clean checks that work for file:/// protocol as well as http/https servers
  const isCustomerPage = path.includes('/customer/');
  const isWorkerPage = path.includes('/worker/');
  const isAdminPage = path.includes('/admin/');

  if (isCustomerPage) {
    if (!token || role !== 'CUSTOMER') {
      redirectToLogin();
    }
  } else if (isWorkerPage) {
    if (!token || role !== 'WORKER') {
      redirectToLogin();
    }
  } else if (isAdminPage) {
    if (!token || role !== 'ADMIN') {
      redirectToLogin();
    }
  }

  function redirectToLogin() {
    if (isCustomerPage || isWorkerPage || isAdminPage) {
      window.location.href = '../login.html';
    } else {
      window.location.href = 'login.html';
    }
  }

  // Global auth helpers
  window.checkSession = function() {
    return token ? { token, role } : null;
  };
})();
