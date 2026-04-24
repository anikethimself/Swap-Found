const API_BASE_URL = window.location.origin + '/api';
const itemForm = document.getElementById('item-form');
const itemGrid = document.getElementById('item-grid');
const feedState = document.getElementById('feed-state');
const itemCount = document.getElementById('item-count');
const userStatus = document.getElementById('user-status');
const formMessage = document.getElementById('form-message');
const submitItemButton = document.getElementById('submit-item-btn');
const cancelEditButton = document.getElementById('cancel-edit-btn');
const formTitle = document.getElementById('form-title');
const dashboardTitle = document.getElementById('dashboard-title');
const dashboardSubtitle = document.getElementById('dashboard-subtitle');
const logoutButton = document.getElementById('logout-btn');
const searchInput = document.getElementById('search-input');
const filterTabs = Array.from(document.querySelectorAll('.filter-tab'));

const user = JSON.parse(localStorage.getItem('user') || 'null');
let activeCategory = 'all';
let activeSearch = '';
let editingItemId = '';
let selectedImageData = '';

/* ---- File upload handling ---- */
const fileInput = document.getElementById('item-image');
const fileUploadBox = document.getElementById('file-upload-box');
const filePreview = document.getElementById('file-preview');
const previewImg = document.getElementById('preview-img');
const removePreviewBtn = document.getElementById('remove-preview');
const fileUploadWrapper = document.getElementById('file-upload-wrapper');

function showPreview(dataUrl) {
    selectedImageData = dataUrl;
    previewImg.src = dataUrl;
    filePreview.classList.remove('hidden');
    fileUploadBox.classList.add('hidden');
    fileInput.classList.add('hidden');
}

function clearPreview() {
    selectedImageData = '';
    previewImg.src = '';
    filePreview.classList.add('hidden');
    fileUploadBox.classList.remove('hidden');
    fileInput.classList.remove('hidden');
    fileInput.value = '';
}

if (fileInput) {
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
            showFormMessage('Image must be under 5 MB.', true);
            fileInput.value = '';
            return;
        }
        const reader = new FileReader();
        reader.onload = (ev) => showPreview(ev.target.result);
        reader.readAsDataURL(file);
    });
}

if (removePreviewBtn) {
    removePreviewBtn.addEventListener('click', clearPreview);
}

/* Drag & drop */
if (fileUploadWrapper) {
    ['dragenter', 'dragover'].forEach((evt) => {
        fileUploadWrapper.addEventListener(evt, (e) => {
            e.preventDefault();
            fileUploadWrapper.classList.add('drag-over');
        });
    });
    ['dragleave', 'drop'].forEach((evt) => {
        fileUploadWrapper.addEventListener(evt, (e) => {
            e.preventDefault();
            fileUploadWrapper.classList.remove('drag-over');
        });
    });
    fileUploadWrapper.addEventListener('drop', (e) => {
        const file = e.dataTransfer.files[0];
        if (!file || !file.type.startsWith('image/')) return;
        if (file.size > 5 * 1024 * 1024) {
            showFormMessage('Image must be under 5 MB.', true);
            return;
        }
        const reader = new FileReader();
        reader.onload = (ev) => showPreview(ev.target.result);
        reader.readAsDataURL(file);
    });
}

function escapeHtml(value = '') {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function showFormMessage(message, isError = false) {
    formMessage.textContent = message;
    formMessage.classList.toggle('error', isError);
    formMessage.classList.toggle('success', !isError && Boolean(message));
}

function getCategoryLabel(category) {
    return category.charAt(0).toUpperCase() + category.slice(1);
}

function getDefaultImage(category) {
    const imageMap = {
        lost: 'asset/lost-item.png',
        found: 'asset/found-item.png',
        exchange: 'asset/exchange-item.png'
    };

    return imageMap[category] || imageMap.exchange;
}

function updateDashboardCopy() {
    if (user) {
        userStatus.textContent = user.name;
        dashboardTitle.textContent = `Welcome back, ${user.name}.`;
        dashboardSubtitle.textContent = 'Manage your own posts, help people recover belongings, and keep the campus exchange moving.';
    } else {
        userStatus.textContent = 'Guest';
        dashboardTitle.textContent = 'Browse the campus feed.';
        dashboardSubtitle.textContent = 'You can explore posts right away, and logging in unlocks posting, editing, and deleting your own items.';
    }
}

function resetForm() {
    itemForm.reset();
    document.getElementById('item-id').value = '';
    document.getElementById('item-category').value = 'lost';
    document.getElementById('item-date').valueAsDate = new Date();
    document.getElementById('item-phone').value = user && user.phone ? user.phone : '';
    editingItemId = '';
    formTitle.textContent = 'Create a new post';
    submitItemButton.textContent = 'Post Item';
    cancelEditButton.classList.add('hidden');
    clearPreview();
    showFormMessage('');
}

function fillForm(item) {
    document.getElementById('item-id').value = item.id;
    document.getElementById('item-title').value = item.title;
    document.getElementById('item-category').value = item.category;
    document.getElementById('item-date').value = new Date(item.date).toISOString().split('T')[0];
    document.getElementById('item-description').value = item.description;
    document.getElementById('item-phone').value = item.owner.phone || '';
    if (item.image) {
        showPreview(item.image);
    } else {
        clearPreview();
    }
    editingItemId = item.id;
    formTitle.textContent = 'Edit your post';
    submitItemButton.textContent = 'Update Item';
    cancelEditButton.classList.remove('hidden');
    showFormMessage('Editing selected post.');
    /* Open modal so user can see the form */
    const postModal = document.getElementById('post-modal');
    if (postModal) { postModal.classList.add('open'); document.body.style.overflow = 'hidden'; }
}

function buildItemCard(item) {
    const isOwner = user && user.email === item.owner.email;
    const safeTitle = escapeHtml(item.title);
    const safeDescription = escapeHtml(item.description);
    const safeOwner = escapeHtml(item.owner.name);
    const safeImage = escapeHtml(item.image || getDefaultImage(item.category));
    const readableDate = new Date(item.date).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    });

    return `
        <article class="item-card" data-item-id="${item.id}">
            <div class="item-card-media">
                <img src="${safeImage}" alt="${safeTitle}" onerror="this.src='${getDefaultImage(item.category)}'">
                <span class="item-badge ${item.category}">${getCategoryLabel(item.category)}</span>
            </div>
            <div class="item-card-body">
                <div class="item-meta">
                    <span>${readableDate}</span>
                    <span>${safeOwner}</span>
                </div>
                <h3>${safeTitle}</h3>
                <p>${safeDescription}</p>
                ${isOwner ? `
                    <div class="item-actions">
                        <button type="button" class="secondary-btn edit-item-btn" data-id="${item.id}">Edit</button>
                        <button type="button" class="danger-btn delete-item-btn" data-id="${item.id}">Delete</button>
                    </div>
                ` : ''}
            </div>
        </article>
    `;
}

function openDetailModal(item) {
    const detailModal = document.getElementById('detail-modal');
    document.getElementById('detail-img').src = item.image || getDefaultImage(item.category);
    document.getElementById('detail-img').onerror = function () { this.src = getDefaultImage(item.category); };
    const badge = document.getElementById('detail-badge');
    badge.textContent = getCategoryLabel(item.category);
    badge.className = 'item-badge ' + item.category;
    document.getElementById('detail-title').textContent = item.title;
    document.getElementById('detail-date').textContent = new Date(item.date).toLocaleDateString('en-IN', {
        day: 'numeric', month: 'long', year: 'numeric'
    });
    document.getElementById('detail-owner').textContent = item.owner.name;
    document.getElementById('detail-description').textContent = item.description;
    document.getElementById('detail-email').textContent = item.owner.email;
    const phoneEl = document.getElementById('detail-phone');
    if (item.owner.phone) {
        phoneEl.textContent = '📞 ' + item.owner.phone;
        phoneEl.style.display = '';
    } else {
        phoneEl.style.display = 'none';
    }
    detailModal.classList.add('open');
    document.body.style.overflow = 'hidden';
}

function closeDetailModal() {
    const detailModal = document.getElementById('detail-modal');
    detailModal.classList.remove('open');
    document.body.style.overflow = '';
}

document.getElementById('close-detail-modal').addEventListener('click', closeDetailModal);
document.getElementById('detail-modal-backdrop').addEventListener('click', closeDetailModal);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDetailModal(); });

async function fetchItems() {
    feedState.textContent = 'Loading items...';
    itemGrid.innerHTML = '';

    try {
        const params = new URLSearchParams();
        if (activeCategory !== 'all') params.set('category', activeCategory);
        if (activeSearch) params.set('search', activeSearch);

        const query = params.toString();
        const response = await fetch(`${API_BASE_URL}/items${query ? `?${query}` : ''}`);
        const items = await response.json();

        if (!response.ok) {
            throw new Error(items.error || 'Failed to fetch items');
        }

        itemCount.textContent = String(items.length);

        if (!items.length) {
            feedState.textContent = 'No items match this filter yet.';
            return;
        }

        feedState.textContent = '';
        itemGrid.innerHTML = items.map(buildItemCard).join('');

        document.querySelectorAll('.item-card').forEach((card) => {
            card.addEventListener('click', (e) => {
                if (e.target.closest('.edit-item-btn') || e.target.closest('.delete-item-btn')) return;
                const selectedItem = items.find((item) => item.id === card.dataset.itemId);
                if (selectedItem) openDetailModal(selectedItem);
            });
        });

        document.querySelectorAll('.edit-item-btn').forEach((button) => {
            button.addEventListener('click', () => {
                const selectedItem = items.find((item) => item.id === button.dataset.id);
                if (selectedItem) fillForm(selectedItem);
            });
        });

        document.querySelectorAll('.delete-item-btn').forEach((button) => {
            button.addEventListener('click', () => deleteItem(button.dataset.id));
        });
    } catch (error) {
        itemCount.textContent = '0';
        feedState.textContent = error.message || 'Could not load items.';
    }
}

async function saveItem(event) {
    event.preventDefault();

    if (!user) {
        showFormMessage('Please log in before posting an item.', true);
        return;
    }

    const payload = {
        title: document.getElementById('item-title').value.trim(),
        description: document.getElementById('item-description').value.trim(),
        category: document.getElementById('item-category').value,
        image: selectedImageData || '',
        date: document.getElementById('item-date').value,
        owner: {
            name: user.name,
            email: user.email,
            phone: document.getElementById('item-phone').value.trim()
        }
    };

    const currentItemId = editingItemId;
    const method = currentItemId ? 'PUT' : 'POST';
    const endpoint = currentItemId ? `${API_BASE_URL}/items/${currentItemId}` : `${API_BASE_URL}/items`;

    try {
        submitItemButton.disabled = true;
        submitItemButton.textContent = currentItemId ? 'Updating...' : 'Posting...';

        const response = await fetch(endpoint, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.error || 'Failed to save item.');
        }

        resetForm();
        showFormMessage(currentItemId ? 'Item updated successfully.' : 'Item posted successfully.');
        await fetchItems();
    } catch (error) {
        showFormMessage(error.message || 'Could not save the item.', true);
    } finally {
        submitItemButton.disabled = false;
        submitItemButton.textContent = editingItemId ? 'Update Item' : 'Post Item';
    }
}

async function deleteItem(itemId) {
    if (!user) {
        return;
    }

    const shouldDelete = window.confirm('Delete this item post?');
    if (!shouldDelete) {
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/items/${itemId}?requesterEmail=${encodeURIComponent(user.email)}`, {
            method: 'DELETE'
        });
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Failed to delete item.');
        }

        if (editingItemId === itemId) {
            resetForm();
        }

        await fetchItems();
    } catch (error) {
        showFormMessage(error.message || 'Could not delete the item.', true);
    }
}

itemForm.addEventListener('submit', saveItem);

cancelEditButton.addEventListener('click', () => {
    resetForm();
});

filterTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
        activeCategory = tab.dataset.category;
        filterTabs.forEach((button) => button.classList.remove('active'));
        tab.classList.add('active');
        fetchItems();
    });
});

searchInput.addEventListener('input', () => {
    activeSearch = searchInput.value.trim();
    fetchItems();
});

logoutButton.addEventListener('click', () => {
    localStorage.removeItem('user');
    window.location.href = 'login.html';
});

const preferredCategory = localStorage.getItem('preferred-item-category');
if (preferredCategory) {
    document.getElementById('item-category').value = preferredCategory;
    const matchingTab = filterTabs.find((tab) => tab.dataset.category === preferredCategory);
    if (matchingTab) {
        filterTabs.forEach((button) => button.classList.remove('active'));
        matchingTab.classList.add('active');
        activeCategory = preferredCategory;
    }
    localStorage.removeItem('preferred-item-category');
}

updateDashboardCopy();
resetForm();
fetchItems();
