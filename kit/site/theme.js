// Runs before the page is drawn, so that a person who chose light does not see a black flash. Dark is the look of the lists.
try { if (localStorage.getItem('theme') === 'light') document.documentElement.dataset.theme = 'light'; } catch { /* storage is off */ }
