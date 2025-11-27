document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('clientForm');
    const clientList = document.getElementById('clientList');
    const clientCount = document.getElementById('clientCount');
    const searchInput = document.getElementById('searchInput');
    const loginForm = document.getElementById('loginForm');
    const logoutBtn = document.getElementById('logoutBtn');

    // Pagination elements
    const prevPageBtn = document.getElementById('prevPage');
    const nextPageBtn = document.getElementById('nextPage');
    const prevPageMobileBtn = document.getElementById('prevPageMobile');
    const nextPageMobileBtn = document.getElementById('nextPageMobile');
    const currentPageSpan = document.getElementById('currentPage');
    const totalPagesSpan = document.getElementById('totalPages');

    // State
    let currentPage = 1;
    let searchQuery = '';
    const limit = 10;

    // --- LOGIN PAGE LOGIC ---
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const formData = new FormData(loginForm);
            const data = Object.fromEntries(formData.entries());
            const errorMessage = document.getElementById('errorMessage');

            try {
                const response = await fetch('/api/login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(data)
                });

                if (response.ok) {
                    window.location.href = 'index.html';
                } else {
                    const error = await response.json();
                    errorMessage.textContent = error.error || 'Login gagal';
                    errorMessage.classList.remove('hidden');
                }
            } catch (err) {
                console.error('Error:', err);
                errorMessage.textContent = 'Terjadi kesalahan koneksi';
                errorMessage.classList.remove('hidden');
            }
        });
    }

    // --- LOGOUT LOGIC ---
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            try {
                await fetch('/api/logout', { method: 'POST' });
                window.location.href = 'login.html';
            } catch (err) {
                console.error('Error:', err);
                window.location.href = 'login.html';
            }
        });
    }

    // --- LIST PAGE LOGIC ---
    if (clientList) {
        // Fetch and display clients on load
        fetchClients();

        // Handle Search
        let debounceTimer;
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                clearTimeout(debounceTimer);
                debounceTimer = setTimeout(() => {
                    searchQuery = e.target.value.trim();
                    currentPage = 1; // Reset to first page on search
                    fetchClients();
                }, 300);
            });
        }

        // Handle Pagination
        if (prevPageBtn) prevPageBtn.addEventListener('click', handlePrevPage);
        if (nextPageBtn) nextPageBtn.addEventListener('click', handleNextPage);
        if (prevPageMobileBtn) prevPageMobileBtn.addEventListener('click', handlePrevPage);
        if (nextPageMobileBtn) nextPageMobileBtn.addEventListener('click', handleNextPage);
    }

    // --- FORM PAGE LOGIC (Create) ---
    if (form) {
        // Handle form submission
        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const formData = new FormData(form);
            const data = Object.fromEntries(formData.entries());

            try {
                const response = await fetch('/api/clients', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(data)
                });

                if (response.status === 401) {
                    window.location.href = 'login.html';
                    return;
                }

                if (response.ok) {
                    alert('Data klien berhasil disimpan!');
                    window.location.href = 'index.html'; // Redirect to list
                } else {
                    const error = await response.json();
                    alert('Gagal menyimpan: ' + error.error);
                }
            } catch (err) {
                console.error('Error:', err);
                alert('Terjadi kesalahan koneksi.');
            }
        });
    }

    // --- EDIT PAGE LOGIC ---
    const editForm = document.getElementById('editForm');
    const loadingMessage = document.getElementById('loadingMessage');

    if (editForm) {
        // Get client ID from URL
        const urlParams = new URLSearchParams(window.location.search);
        const clientId = urlParams.get('id');

        if (!clientId) {
            loadingMessage.textContent = 'ID klien tidak ditemukan';
            return;
        }

        // Fetch and populate client data
        async function loadClientData() {
            try {
                const response = await fetch(`/api/clients/${clientId}`);

                if (response.status === 401) {
                    window.location.href = 'login.html';
                    return;
                }

                if (!response.ok) {
                    loadingMessage.textContent = 'Klien tidak ditemukan';
                    return;
                }

                const client = await response.json();

                if (!client) {
                    loadingMessage.textContent = 'Klien tidak ditemukan';
                    return;
                }

                // Populate form
                document.getElementById('clientId').value = client.id;
                document.getElementById('name').value = client.name;
                document.getElementById('description').value = client.description || '';

                document.getElementById('ownerName').value = client.ownerName || '';
                document.getElementById('email').value = client.email || '';
                document.getElementById('mobileNumber').value = client.mobileNumber || '';

                document.getElementById('contractStart').value = client.contractStart;
                document.getElementById('contractEnd').value = client.contractEnd;
                document.getElementById('contractRate').value = client.contractRate || '';

                document.getElementById('billingDate').value = client.billingDate || '';
                document.getElementById('dueDate').value = client.dueDate || '';

                // Show form, hide loading
                loadingMessage.classList.add('hidden');
                editForm.classList.remove('hidden');
            } catch (err) {
                console.error('Error:', err);
                loadingMessage.textContent = 'Gagal memuat data';
            }
        }

        loadClientData();

        // Handle form submission
        editForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const formData = new FormData(editForm);
            const data = Object.fromEntries(formData.entries());
            const id = data.id;
            delete data.id; // Remove ID from body

            try {
                const response = await fetch(`/api/clients/${id}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(data)
                });

                if (response.status === 401) {
                    window.location.href = 'login.html';
                    return;
                }

                if (response.ok) {
                    alert('Data klien berhasil diperbarui!');
                    window.location.href = 'index.html';
                } else {
                    const error = await response.json();
                    alert('Gagal memperbarui: ' + error.error);
                }
            } catch (err) {
                console.error('Error:', err);
                alert('Terjadi kesalahan koneksi.');
            }
        });
    }

    // --- DETAIL PAGE LOGIC ---
    const clientDetail = document.getElementById('clientDetail');
    if (clientDetail) {
        const urlParams = new URLSearchParams(window.location.search);
        const clientId = urlParams.get('id');

        if (!clientId) {
            loadingMessage.textContent = 'ID klien tidak ditemukan';
            return;
        }

        async function loadDetailData() {
            try {
                const response = await fetch(`/api/clients/${clientId}`);

                if (response.status === 401) {
                    window.location.href = 'login.html';
                    return;
                }

                if (!response.ok) {
                    loadingMessage.textContent = 'Klien tidak ditemukan';
                    return;
                }

                const client = await response.json();

                // Populate Data
                document.getElementById('clientName').textContent = client.name;
                document.getElementById('clientIdDisplay').textContent = client.id;
                document.getElementById('clientDescription').textContent = client.description || '-';

                document.getElementById('contractStart').textContent = formatDate(client.contractStart);
                document.getElementById('contractEnd').textContent = formatDate(client.contractEnd);
                document.getElementById('contractRate').textContent = client.contractRate || '-';

                document.getElementById('ownerName').textContent = client.ownerName || '-';
                document.getElementById('email').textContent = client.email || '-';
                document.getElementById('mobileNumber').textContent = client.mobileNumber || '-';

                document.getElementById('billingDate').textContent = client.billingDate ? formatDate(client.billingDate) : '-';
                document.getElementById('dueDate').textContent = client.dueDate ? formatDate(client.dueDate) : '-';

                document.getElementById('createdAt').textContent = new Date(client.createdAt).toLocaleDateString('id-ID');
                document.getElementById('updatedAt').textContent = client.updatedAt ? new Date(client.updatedAt).toLocaleDateString('id-ID') : '-';

                // Status Badges
                const today = new Date();
                const endDate = new Date(client.contractEnd);
                const isExpired = today > endDate;
                const statusClass = isExpired ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800';
                const statusText = isExpired ? 'Kontrak Habis' : 'Aktif';

                let badgesHtml = `<span class="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${statusClass}">${statusText}</span>`;

                if (client.dueDate && !isExpired) {
                    const dueDate = new Date(client.dueDate);
                    const diffTime = dueDate - today;
                    const daysUntilDue = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                    if (daysUntilDue >= 0 && daysUntilDue <= 7) {
                        badgesHtml += `<span class="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">⚠️ Jatuh tempo ${daysUntilDue} hari lagi</span>`;
                    }
                }
                document.getElementById('statusBadges').innerHTML = badgesHtml;

                // Setup Buttons
                document.getElementById('editBtn').href = `edit.html?id=${client.id}`;
                document.getElementById('deleteBtn').onclick = () => deleteClient(client.id);

                // Show content
                loadingMessage.classList.add('hidden');
                clientDetail.classList.remove('hidden');

            } catch (err) {
                console.error('Error:', err);
                loadingMessage.textContent = 'Gagal memuat data';
            }
        }

        loadDetailData();
    }

    // --- ARCHIVE PAGE LOGIC ---
    const archiveList = document.getElementById('archiveList');
    if (archiveList) {
        async function fetchArchivedClients() {
            try {
                const response = await fetch('/api/clients/archived');

                if (response.status === 401) {
                    window.location.href = 'login.html';
                    return;
                }

                const clients = await response.json();
                renderArchivedClients(clients);
            } catch (err) {
                console.error('Error fetching archived clients:', err);
                archiveList.innerHTML = '<div class="p-6 text-center text-red-500">Gagal memuat data arsip.</div>';
            }
        }

        function renderArchivedClients(clients) {
            if (!clients || clients.length === 0) {
                archiveList.innerHTML = `
                    <div class="p-8 text-center text-gray-500 flex flex-col items-center">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 text-gray-300 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                        </svg>
                        <p>Belum ada data arsip.</p>
                    </div>`;
                return;
            }

            archiveList.innerHTML = clients.map(client => {
                const start = formatDate(client.contractStart);
                const end = formatDate(client.contractEnd);
                const archivedAt = client.archivedAt ? new Date(client.archivedAt).toLocaleDateString('id-ID', {
                    day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
                }) : '-';

                return `
                    <div class="p-6 hover:bg-gray-50 transition duration-150">
                        <div class="flex justify-between items-start mb-3">
                            <div>
                                <h3 class="text-lg font-bold text-gray-900">${client.name}</h3>
                                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 mt-1">
                                    Diarsipkan
                                </span>
                            </div>
                            <div class="text-right">
                                <div class="text-xs text-gray-400">ID: ${client.id.slice(-6)}</div>
                                <div class="text-xs text-gray-500 mt-1">
                                    Diarsipkan pada: <br>
                                    <span class="font-medium">${archivedAt}</span>
                                </div>
                            </div>
                        </div>
                        
                        <div class="grid grid-cols-2 gap-4 text-sm mt-4 opacity-75">
                            <div class="bg-gray-50 p-3 rounded-lg border border-gray-100">
                                <p class="text-gray-500 text-xs uppercase tracking-wide font-semibold mb-1">Periode Kontrak (Terakhir)</p>
                                <p class="text-gray-800 font-medium">${start} <span class="text-gray-400 mx-1">s/d</span> ${end}</p>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        }

        fetchArchivedClients();
    }

    // --- SHARED FUNCTIONS ---

    function handlePrevPage() {
        if (currentPage > 1) {
            currentPage--;
            fetchClients();
        }
    }

    function handleNextPage() {
        currentPage++;
        fetchClients();
    }

    async function fetchClients() {
        try {
            const params = new URLSearchParams({
                page: currentPage,
                limit: limit,
                q: searchQuery
            });

            const response = await fetch(`/api/clients?${params}`);

            if (response.status === 401) {
                window.location.href = 'login.html';
                return;
            }

            const result = await response.json();

            renderClients(result.data);
            updatePagination(result);
        } catch (err) {
            console.error('Error fetching clients:', err);
            if (clientList) {
                clientList.innerHTML = '<div class="p-6 text-center text-red-500">Gagal memuat data.</div>';
            }
        }
    }

    function updatePagination(result) {
        if (currentPageSpan) currentPageSpan.textContent = result.page;
        if (totalPagesSpan) totalPagesSpan.textContent = result.totalPages || 1;
        if (clientCount) clientCount.textContent = `${result.total} Klien`;

        // Disable/Enable buttons
        const isFirst = result.page <= 1;
        const isLast = result.page >= result.totalPages;

        [prevPageBtn, prevPageMobileBtn].forEach(btn => {
            if (btn) {
                btn.disabled = isFirst;
                btn.classList.toggle('opacity-50', isFirst);
                btn.classList.toggle('cursor-not-allowed', isFirst);
            }
        });

        [nextPageBtn, nextPageMobileBtn].forEach(btn => {
            if (btn) {
                btn.disabled = isLast;
                btn.classList.toggle('opacity-50', isLast);
                btn.classList.toggle('cursor-not-allowed', isLast);
            }
        });
    }

    function renderClients(clients) {
        if (!clientList) return;

        if (!clients || clients.length === 0) {
            clientList.innerHTML = `
                <div class="p-8 text-center text-gray-500 flex flex-col items-center">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 text-gray-300 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                    <p>Tidak ada data klien${searchQuery ? ' yang cocok' : ''}.</p>
                </div>`;
            return;
        }

        clientList.innerHTML = clients.map(client => {
            const start = formatDate(client.contractStart);
            const end = formatDate(client.contractEnd);
            const billing = client.billingDate ? formatDate(client.billingDate) : '-';
            const due = client.dueDate ? formatDate(client.dueDate) : '-';

            // Calculate status
            const today = new Date();
            const endDate = new Date(client.contractEnd);
            const isExpired = today > endDate;
            const statusClass = isExpired ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800';
            const statusText = isExpired ? 'Kontrak Habis' : 'Aktif';

            // Calculate days until due date
            let daysUntilDue = null;
            let showWarning = false;
            if (client.dueDate && !isExpired) {
                const dueDate = new Date(client.dueDate);
                const diffTime = dueDate - today;
                daysUntilDue = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                showWarning = daysUntilDue >= 0 && daysUntilDue <= 7;
            }

            return `
                <div class="p-6 hover:bg-gray-50 transition duration-150 group cursor-pointer" onclick="window.location.href='detail.html?id=${client.id}'">
                    <div class="flex justify-between items-start mb-3">
                        <div>
                            <h3 class="text-lg font-bold text-gray-900 group-hover:text-blue-600 transition">${client.name}</h3>
                            <div class="flex gap-2 mt-1">
                                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusClass}">
                                    ${statusText}
                                </span>
                                ${showWarning ? `
                                    <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                                        ⚠️ Jatuh tempo ${daysUntilDue} hari lagi
                                    </span>
                                ` : ''}
                            </div>
                        </div>
                        <div class="flex flex-col items-end gap-2">
                            <div class="text-xs text-gray-400">
                                ID: ${client.id.slice(-6)}
                            </div>
                            <div class="flex gap-2 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition" onclick="event.stopPropagation()">
                                <a href="edit.html?id=${client.id}" class="text-blue-500 hover:text-blue-700 text-sm font-medium transition">
                                    Edit
                                </a>
                                <button onclick="deleteClient('${client.id}')" class="text-red-500 hover:text-red-700 text-sm font-medium transition">
                                    Hapus
                                </button>
                            </div>
                        </div>
                    </div>
                    
                    <div class="grid grid-cols-2 gap-4 text-sm mt-4">
                        <div class="bg-gray-50 p-3 rounded-lg border border-gray-100">
                            <p class="text-gray-500 text-xs uppercase tracking-wide font-semibold mb-1">Periode Kontrak</p>
                            <p class="text-gray-800 font-medium">${start} <span class="text-gray-400 mx-1">s/d</span> ${end}</p>
                        </div>
                        <div class="bg-blue-50 p-3 rounded-lg border border-blue-100">
                            <p class="text-blue-600 text-xs uppercase tracking-wide font-semibold mb-1">Tagihan & Jatuh Tempo</p>
                            <div class="flex justify-between">
                                <div>
                                    <span class="text-xs text-blue-400 block">Tagihan</span>
                                    <span class="text-blue-900 font-medium">${billing}</span>
                                </div>
                                <div class="text-right">
                                    <span class="text-xs text-blue-400 block">Jatuh Tempo</span>
                                    <span class="text-blue-900 font-medium">${due}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    // Expose deleteClient to global scope so onclick works
    window.deleteClient = async function (id) {
        if (!confirm('Apakah Anda yakin ingin menghapus (mengarsipkan) klien ini?')) {
            return;
        }

        try {
            const response = await fetch(`/api/clients/${id}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                alert('Klien berhasil diarsipkan.');
                if (clientList) {
                    fetchClients(); // Refresh list
                } else {
                    window.location.href = 'index.html'; // Redirect if on detail page
                }
            } else {
                const result = await response.json();
                alert('Gagal menghapus: ' + (result.error || 'Unknown error'));
            }
        } catch (err) {
            console.error('Error deleting client:', err);
            alert('Terjadi kesalahan koneksi.');
        }
    };

    function formatDate(dateString) {
        if (!dateString) return '-';
        const options = { day: 'numeric', month: 'long', year: 'numeric' };
        return new Date(dateString).toLocaleDateString('id-ID', options);
    }
});
