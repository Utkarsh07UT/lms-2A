/**
 * LibraryLink - Library Management System Logic
 * Vanilla JS implementation using localStorage
 */

// --- 1. State & Storage Utilities ---
const DB_USERS = 'lms_users';
const DB_BOOKS = 'lms_books';
const DB_BORROWS = 'lms_borrowings';

let currentUser = null; // null or { id, username, role, name }

function getStorage(key, defaultVal = []) {
    return JSON.parse(localStorage.getItem(key)) || defaultVal;
}

function setStorage(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

function generateId() {
    return Math.random().toString(36).substr(2, 9);
}

// Initial Data Seeding (if empty)
function initDB() {
    if (!localStorage.getItem(DB_BOOKS)) {
        const defaultBooks = [
            { id: generateId(), title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', category: 'Fiction', isAvailable: true },
            { id: generateId(), title: '1984', author: 'George Orwell', category: 'Fiction', isAvailable: true },
            { id: generateId(), title: 'To Kill a Mockingbird', author: 'Harper Lee', category: 'Fiction', isAvailable: true },
        ];
        setStorage(DB_BOOKS, defaultBooks);
    }
}

// --- 2. DOM Elements & Navigation ---
// Views
const authContainer = document.getElementById('auth-container');
const landingView = document.getElementById('landing-view');
const adminLoginView = document.getElementById('admin-login-view');
const userLoginView = document.getElementById('user-login-view');
const userSignupView = document.getElementById('user-signup-view');

const adminDashboardView = document.getElementById('admin-dashboard-view');
const userDashboardView = document.getElementById('user-dashboard-view');

// Auth Switchers
document.getElementById('btn-goto-admin-login').addEventListener('click', () => switchAuthView(adminLoginView));
document.getElementById('btn-goto-user-login').addEventListener('click', () => switchAuthView(userLoginView));
document.getElementById('link-goto-signup').addEventListener('click', (e) => { e.preventDefault(); switchAuthView(userSignupView); });
document.querySelectorAll('.btn-back-landing').forEach(btn => btn.addEventListener('click', () => switchAuthView(landingView)));

function switchAuthView(viewElement) {
    [landingView, adminLoginView, userLoginView, userSignupView].forEach(v => v.classList.add('hidden'));
    viewElement.classList.remove('hidden');
}

// Global View Switching
function switchGlobalView(viewElement) {
    [authContainer, adminDashboardView, userDashboardView].forEach(v => v.classList.add('hidden'));
    viewElement.classList.remove('hidden');
}

// Logout
document.querySelectorAll('.btn-logout').forEach(btn => {
    btn.addEventListener('click', () => {
        currentUser = null;
        switchGlobalView(authContainer);
        switchAuthView(landingView);
    });
});

// Toast Notifications
const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toast-message');
function showToast(msg, isError = false) {
    toastMessage.textContent = msg;
    toast.style.background = isError ? '#ef4444' : '#334155';
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}


// --- 3. Authentication ---

// Admin Login
document.getElementById('admin-login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const u = document.getElementById('admin-username').value;
    const p = document.getElementById('admin-password').value;
    
    if (u === 'admin' && p === 'admin123') {
        currentUser = { id: 'admin', username: 'admin', role: 'admin', name: 'Admin' };
        e.target.reset();
        initAdminDashboard();
    } else {
        showToast('Invalid admin credentials', true);
    }
});

// User Signup
document.getElementById('user-signup-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('signup-name').value;
    const username = document.getElementById('signup-username').value;
    const password = document.getElementById('signup-password').value;

    const users = getStorage(DB_USERS);
    if (users.find(u => u.username === username)) {
        return showToast('Username already exists!', true);
    }

    users.push({ id: generateId(), name, username, password });
    setStorage(DB_USERS, users);
    showToast('Account created! Please login.');
    e.target.reset();
    switchAuthView(userLoginView);
});

// User Login
document.getElementById('user-login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const u = document.getElementById('login-username').value;
    const p = document.getElementById('login-password').value;

    const users = getStorage(DB_USERS);
    const user = users.find(usr => usr.username === u && usr.password === p);

    if (user) {
        currentUser = { id: user.id, username: user.username, role: 'user', name: user.name };
        e.target.reset();
        initUserDashboard();
    } else {
        showToast('Invalid username or password', true);
    }
});


// --- 4. Admin Dashboard Logic ---

// Admin Tab Navigation
adminDashboardView.querySelectorAll('.nav-item').forEach(nav => {
    nav.addEventListener('click', (e) => {
        e.preventDefault();
        adminDashboardView.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
        nav.classList.add('active');
        const targetId = nav.getAttribute('data-target');
        ['admin-overview', 'admin-books', 'admin-borrowings'].forEach(id => {
            document.getElementById(id).classList.add('hidden');
        });
        document.getElementById(targetId).classList.remove('hidden');
    });
});

function initAdminDashboard() {
    switchGlobalView(adminDashboardView);
    updateAdminStats();
    renderAdminBooks();
    renderAdminBorrowings();
}

function updateAdminStats() {
    const books = getStorage(DB_BOOKS);
    const total = books.length;
    const available = books.filter(b => b.isAvailable).length;
    const borrowed = total - available;

    document.getElementById('stat-total-books').textContent = total;
    document.getElementById('stat-avail-books').textContent = available;
    document.getElementById('stat-borrowed-books').textContent = borrowed;
}

// Admin: Add/Edit Book Form Toggle
const bookFormContainer = document.getElementById('book-form-container');
document.getElementById('btn-show-add-book').addEventListener('click', () => {
    bookFormContainer.classList.remove('hidden');
    document.getElementById('book-form').reset();
    document.getElementById('book-id').value = '';
    document.getElementById('book-form-title').textContent = 'Add New Book';
});
document.getElementById('btn-cancel-book').addEventListener('click', () => {
    bookFormContainer.classList.add('hidden');
});

// Admin: Save Book
document.getElementById('book-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('book-id').value;
    const title = document.getElementById('book-title').value;
    const author = document.getElementById('book-author').value;
    const category = document.getElementById('book-category').value;

    let books = getStorage(DB_BOOKS);

    if (id) {
        // Edit Mode
        const index = books.findIndex(b => b.id === id);
        if (index > -1) {
            books[index].title = title;
            books[index].author = author;
            books[index].category = category;
            showToast('Book updated successfully');
        }
    } else {
        // Add Mode
        books.push({ id: generateId(), title, author, category, isAvailable: true });
        showToast('Book added successfully');
    }

    setStorage(DB_BOOKS, books);
    bookFormContainer.classList.add('hidden');
    renderAdminBooks();
    updateAdminStats();
});

// Admin: Render Books Table
function renderAdminBooks(filter = '') {
    const tbody = document.getElementById('admin-books-tbody');
    const books = getStorage(DB_BOOKS);
    tbody.innerHTML = '';

    const filtered = books.filter(b => 
        b.title.toLowerCase().includes(filter.toLowerCase()) || 
        b.author.toLowerCase().includes(filter.toLowerCase())
    );

    filtered.forEach(book => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>#${book.id.substring(0,5)}</td>
            <td class="font-semibold">${book.title}</td>
            <td>${book.author}</td>
            <td><span class="category-badge">${book.category || 'N/A'}</span></td>
            <td><span class="status-badge ${book.isAvailable ? 'status-avail' : 'status-borrowed'}">
                ${book.isAvailable ? 'Available' : 'Issued'}
            </span></td>
            <td>
                <button class="btn btn-sm btn-ghost" onclick="editBook('${book.id}')"><i class="fa fa-edit"></i></button>
                <button class="btn btn-sm btn-ghost" onclick="deleteBook('${book.id}')"><i class="fa fa-trash text-red-500"></i></button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// Global functions for inline onclick bindings (Admin)
window.editBook = function(id) {
    const book = getStorage(DB_BOOKS).find(b => b.id === id);
    if (!book) return;
    
    document.getElementById('book-form-title').textContent = 'Edit Book';
    document.getElementById('book-id').value = book.id;
    document.getElementById('book-title').value = book.title;
    document.getElementById('book-author').value = book.author;
    document.getElementById('book-category').value = book.category || '';
    bookFormContainer.classList.remove('hidden');
};

window.deleteBook = function(id) {
    if(!confirm('Are you sure you want to delete this book?')) return;
    let books = getStorage(DB_BOOKS);
    // Check if it's currently borrowed
    const borrows = getStorage(DB_BORROWS);
    const isRented = borrows.find(br => br.bookId === id && !br.isReturned);
    if(isRented) {
        return showToast('Cannot delete a book that is currently borrowed.', true);
    }
    books = books.filter(b => b.id !== id);
    setStorage(DB_BOOKS, books);
    showToast('Book deleted');
    renderAdminBooks();
    updateAdminStats();
};

document.getElementById('admin-search-books').addEventListener('input', (e) => {
    renderAdminBooks(e.target.value);
});

// Admin: Render Borrowings 
function renderAdminBorrowings() {
    const tbody = document.getElementById('admin-borrowed-tbody');
    tbody.innerHTML = '';
    const borrows = getStorage(DB_BORROWS).filter(b => !b.isReturned);
    const books = getStorage(DB_BOOKS);
    const users = getStorage(DB_USERS);

    borrows.forEach(br => {
        const book = books.find(b => b.id === br.bookId);
        const user = users.find(u => u.id === br.userId);
        
        if (!book || !user) return; // stale data protection

        // Check if overdue
        const due = new Date(br.dueDate);
        const today = new Date();
        const isOverdue = today > due;

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>
                <strong>${book.title}</strong><br>
                <small class="text-muted">by ${book.author}</small>
            </td>
            <td>${user.name} (@${user.username})</td>
            <td>${new Date(br.borrowDate).toLocaleDateString()}</td>
            <td><span class="${isOverdue ? 'text-danger font-semibold' : ''}">${due.toLocaleDateString()}</span></td>
            <td><span class="status-badge ${isOverdue ? 'status-due' : 'status-borrowed'}">
                ${isOverdue ? 'Overdue!' : 'Borrowed'}
            </span></td>
        `;
        tbody.appendChild(tr);
    });
}


// --- 5. User Dashboard Logic ---

// User Tab Navigation
userDashboardView.querySelectorAll('.nav-item').forEach(nav => {
    nav.addEventListener('click', (e) => {
        e.preventDefault();
        userDashboardView.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
        nav.classList.add('active');
        const targetId = nav.getAttribute('data-target');
        ['user-home', 'user-mybooks'].forEach(id => document.getElementById(id).classList.add('hidden'));
        document.getElementById(targetId).classList.remove('hidden');
    });
});

function initUserDashboard() {
    switchGlobalView(userDashboardView);
    document.getElementById('user-name-display').textContent = currentUser.name;
    document.getElementById('user-avatar-initial').textContent = currentUser.name.charAt(0).toUpperCase();
    
    checkNotifications();
    renderUserAvailableBooks();
    renderUserMyBooks();
}

function checkNotifications() {
    const notifiesArea = document.getElementById('user-notifications');
    notifiesArea.innerHTML = '';
    const borrows = getStorage(DB_BORROWS).filter(b => b.userId === currentUser.id && !b.isReturned);
    const books = getStorage(DB_BOOKS);
    const today = new Date();

    borrows.forEach(br => {
        const due = new Date(br.dueDate);
        const diffTime = due - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        const book = books.find(b => b.id === br.bookId);

        if (diffDays <= 2 && diffDays >= 0) {
            notifiesArea.innerHTML += `
                <div class="alert">
                    <i class="fa fa-bell"></i>
                    Reminder: '${book.title}' is due in ${diffDays} day(s).
                </div>
            `;
        } else if (diffDays < 0) {
            notifiesArea.innerHTML += `
                <div class="alert" style="background:#fef2f2; border-color:#f87171;">
                    <i class="fa fa-exclamation-triangle"></i>
                    Alert: '${book.title}' is overdue by ${Math.abs(diffDays)} day(s)! Return immediately.
                </div>
            `;
        }
    });
}

function renderUserAvailableBooks(filter = '') {
    const grid = document.getElementById('user-available-books-grid');
    grid.innerHTML = '';
    const books = getStorage(DB_BOOKS).filter(b => b.isAvailable);
    
    const filtered = books.filter(b => 
        b.title.toLowerCase().includes(filter.toLowerCase()) || 
        b.author.toLowerCase().includes(filter.toLowerCase())
    );

    if (filtered.length === 0) {
        grid.innerHTML = '<p class="text-muted col-span-full">No books available at the moment.</p>';
        return;
    }

    filtered.forEach(book => {
        const div = document.createElement('div');
        div.className = 'book-card';
        div.innerHTML = `
            <div class="book-card-icon"><i class="fa fa-book"></i></div>
            <h4>${book.title}</h4>
            <p>${book.author}</p>
            <p class="mb-4"><span class="category-badge">${book.category || 'N/A'}</span></p>
            <button class="btn btn-primary" onclick="openBorrowModal('${book.id}')">Borrow Book</button>
        `;
        grid.appendChild(div);
    });
}

document.getElementById('user-search-books').addEventListener('input', (e) => {
    renderUserAvailableBooks(e.target.value);
});

// Borrow Modal Logic
const borrowModal = document.getElementById('borrow-modal');
const modalBackdrop = document.getElementById('modal-backdrop');

window.openBorrowModal = function(bookId) {
    // Check limit
    const activeBorrows = getStorage(DB_BORROWS).filter(b => b.userId === currentUser.id && !b.isReturned);
    if (activeBorrows.length >= 3) {
        return showToast('You have reached the maximum limit of 3 borrowed books.', true);
    }

    const book = getStorage(DB_BOOKS).find(b => b.id === bookId);
    document.getElementById('borrow-book-title').textContent = `Book: ${book.title}`;
    document.getElementById('borrow-book-id').value = bookId;
    
    // Set min date to tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    document.getElementById('borrow-due-date').min = tomorrow.toISOString().split('T')[0];
    document.getElementById('borrow-due-date').value = '';

    borrowModal.classList.remove('hidden');
    modalBackdrop.classList.remove('hidden');
};

document.getElementById('btn-cancel-borrow').addEventListener('click', closeBorrowModal);
modalBackdrop.addEventListener('click', closeBorrowModal);

function closeBorrowModal() {
    borrowModal.classList.add('hidden');
    modalBackdrop.classList.add('hidden');
}

// Confirm Borrow
document.getElementById('borrow-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const bookId = document.getElementById('borrow-book-id').value;
    const dueDate = document.getElementById('borrow-due-date').value;

    let borrows = getStorage(DB_BORROWS);
    let books = getStorage(DB_BOOKS);

    // Update Book Status
    const bookIndex = books.findIndex(b => b.id === bookId);
    if(bookIndex > -1){
        books[bookIndex].isAvailable = false;
        setStorage(DB_BOOKS, books);
    }

    // Add Borrow Record
    borrows.push({
        id: generateId(),
        bookId,
        userId: currentUser.id,
        borrowDate: new Date().toISOString(),
        dueDate,
        isReturned: false
    });
    setStorage(DB_BORROWS, borrows);

    showToast('Book borrowed successfully!');
    closeBorrowModal();
    renderUserAvailableBooks(document.getElementById('user-search-books').value);
    renderUserMyBooks();
    checkNotifications();
});

function renderUserMyBooks() {
    const tbody = document.getElementById('user-mybooks-tbody');
    tbody.innerHTML = '';
    
    const activeBorrows = getStorage(DB_BORROWS).filter(b => b.userId === currentUser.id && !b.isReturned);
    document.getElementById('user-quota-used').textContent = activeBorrows.length;

    const books = getStorage(DB_BOOKS);

    if (activeBorrows.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">You have no active borrowed books.</td></tr>';
        return;
    }

    activeBorrows.forEach(br => {
        const book = books.find(b => b.id === br.bookId);
        if (!book) return;

        const tr = document.createElement('tr');
        const due = new Date(br.dueDate);
        const isOverdue = new Date() > due;

        tr.innerHTML = `
            <td class="font-semibold">${book.title}</td>
            <td>${book.author}</td>
            <td>${new Date(br.borrowDate).toLocaleDateString()}</td>
            <td><span class="${isOverdue ? 'text-danger font-semibold' : ''}">${due.toLocaleDateString()}</span></td>
            <td>
                <button class="btn btn-sm btn-success" onclick="returnBook('${br.id}')"><i class="fa fa-undo"></i> Return</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

window.returnBook = function(borrowId) {
    if(!confirm('Are you sure you want to return this book?')) return;
    
    let borrows = getStorage(DB_BORROWS);
    let books = getStorage(DB_BOOKS);

    const borrowIndex = borrows.findIndex(b => b.id === borrowId);
    if(borrowIndex > -1){
        borrows[borrowIndex].isReturned = true;
        
        // Make book available again
        const bookId = borrows[borrowIndex].bookId;
        const bookIndex = books.findIndex(b => b.id === bookId);
        if(bookIndex > -1){
            books[bookIndex].isAvailable = true;
        }

        setStorage(DB_BORROWS, borrows);
        setStorage(DB_BOOKS, books);

        showToast('Book returned successfully!');
        renderUserMyBooks();
        renderUserAvailableBooks(); // If user stays on different tabs, update state
        checkNotifications();
    }
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    initDB();
});
