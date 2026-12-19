(() => {
  // Mobile sidebar drawer
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebarBackdrop');
  const toggleBtn = document.getElementById('sidebarToggle');
  const closeBtn = document.getElementById('sidebarClose');

  const openSidebar = () => {
    sidebar?.classList.add('is-open');
    backdrop?.classList.add('is-open');
  };

  const closeSidebar = () => {
    sidebar?.classList.remove('is-open');
    backdrop?.classList.remove('is-open');
  };

  toggleBtn?.addEventListener('click', openSidebar);
  closeBtn?.addEventListener('click', closeSidebar);
  backdrop?.addEventListener('click', closeSidebar);

  // Dismissible flash alerts + gentle auto-dismiss for success alerts
  document.querySelectorAll('.alert').forEach((alert) => {
    const close = alert.querySelector('.alert-close');
    const dismiss = () => {
      alert.classList.add('fade-out');
      window.setTimeout(() => alert.remove(), 250);
    };

    close?.addEventListener('click', dismiss);

    if (alert.dataset.autoDismiss === 'true') {
      window.setTimeout(dismiss, 4500);
    }
  });

  // Delete confirmation dialogs
  document.querySelectorAll('form[data-confirm]').forEach((form) => {
    form.addEventListener('submit', (event) => {
      const message = form.dataset.confirm || 'Are you sure?';
      if (!window.confirm(message)) {
        event.preventDefault();
      }
    });
  });

  // Auto-submit quick status dropdowns
  document.querySelectorAll('select[data-auto-submit="true"]').forEach((select) => {
    select.addEventListener('change', () => {
      select.form?.submit();
    });
  });

  // Keep progress range slider, percentage readout, and status dropdown in sync
  document.querySelectorAll('input[type="range"][data-range-output]').forEach((range) => {
    const output = document.getElementById(range.dataset.rangeOutput);
    const statusSelect = range.dataset.syncStatus
      ? document.getElementById(range.dataset.syncStatus)
      : null;

    const updateLabel = () => {
      const val = Number(range.value);
      if (output) output.textContent = `${val}%`;
      if (statusSelect) {
        if (val === 100) {
          statusSelect.value = 'Completed';
        } else if (val === 0) {
          statusSelect.value = 'Pending';
        } else if (statusSelect.value === 'Completed' || statusSelect.value === 'Pending') {
          statusSelect.value = 'In Progress';
        }
      }
    };

    range.addEventListener('input', updateLabel);
  });

  document.querySelectorAll('select[data-sync-progress]').forEach((select) => {
    const range = document.getElementById(select.dataset.syncProgress);
    if (!range) return;
    const output = range.dataset.rangeOutput
      ? document.getElementById(range.dataset.rangeOutput)
      : null;

    select.addEventListener('change', () => {
      if (select.value === 'Completed') {
        range.value = '100';
      } else if (select.value === 'Pending') {
        range.value = '0';
      } else if (select.value === 'In Progress') {
        const current = Number(range.value);
        if (current === 0) range.value = '25';
        if (current === 100) range.value = '50';
      }
      if (output) output.textContent = `${range.value}%`;
    });
  });
})();
