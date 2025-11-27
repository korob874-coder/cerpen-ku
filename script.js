// Data cerpen (akan diganti dengan data dari server)
let cerpenData = [];

// DOM Elements
const cerpenContainer = document.getElementById('cerpenContainer');
const searchInput = document.getElementById('searchInput');
const modal = document.getElementById('cerpenModal');
const modalBody = document.getElementById('modalBody');
const closeBtn = document.querySelector('.close');

// Fetch data dari server
async function loadCerpen() {
    try {
        const response = await fetch('/api/cerpen');
        cerpenData = await response.json();
        displayCerpen(cerpenData);
    } catch (error) {
        console.error('Error loading cerpen:', error);
    }
}

// Display cerpen
function displayCerpen(cerpenList) {
    cerpenContainer.innerHTML = '';
    
    cerpenList.forEach(cerpen => {
        const cerpenCard = document.createElement('div');
        cerpenCard.className = 'cerpen-card';
        cerpenCard.onclick = () => openCerpen(cerpen.id);
        
        cerpenCard.innerHTML = `
            <img src="${cerpen.image}" alt="${cerpen.title}" class="cerpen-image">
            <div class="cerpen-content">
                <h3 class="cerpen-title">${cerpen.title}</h3>
                <p class="cerpen-excerpt">${cerpen.excerpt}</p>
                <div class="cerpen-meta">
                    <span class="cerpen-genre">${cerpen.genre}</span>
                    <span class="cerpen-date">${formatDate(cerpen.date)}</span>
                </div>
            </div>
        `;
        
        cerpenContainer.appendChild(cerpenCard);
    });
}

// Filter cerpen berdasarkan kategori
function filterCerpen(genre) {
    const buttons = document.querySelectorAll('.category-btn');
    buttons.forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    if (genre === 'all') {
        displayCerpen(cerpenData);
    } else {
        const filtered = cerpenData.filter(cerpen => cerpen.genre === genre);
        displayCerpen(filtered);
    }
}

// Search functionality
function searchCerpen() {
    const query = searchInput.value.toLowerCase();
    const filtered = cerpenData.filter(cerpen => 
        cerpen.title.toLowerCase().includes(query) ||
        cerpen.content.toLowerCase().includes(query) ||
        cerpen.genre.toLowerCase().includes(query)
    );
    displayCerpen(filtered);
}

// Open cerpen modal
async function openCerpen(cerpenId) {
    try {
        const response = await fetch(`/api/cerpen/${cerpenId}`);
        const cerpen = await response.json();
        
        modalBody.innerHTML = `
            <h2>${cerpen.title}</h2>
            <img src="${cerpen.image}" alt="${cerpen.title}" style="width: 100%; max-height: 300px; object-fit: cover; border-radius: 10px; margin: 20px 0;">
            <div class="cerpen-meta" style="margin-bottom: 20px;">
                <span><strong>Genre:</strong> ${cerpen.genre}</span>
                <span><strong>Tanggal:</strong> ${formatDate(cerpen.date)}</span>
            </div>
            <div class="cerpen-content-full">
                ${cerpen.content}
            </div>
            <div class="comments-section">
                <h3>Komentar</h3>
                <div class="comment-form">
                    <div class="form-group">
                        <input type="text" id="commentName" placeholder="Nama Anda" required>
                    </div>
                    <div class="form-group">
                        <textarea id="commentText" placeholder="Tulis komentar Anda..." required></textarea>
                    </div>
                    <button class="submit-btn" onclick="addComment(${cerpenId})">Kirim Komentar</button>
                </div>
                <div id="comments-${cerpenId}" class="comment-list">
                    ${renderComments(cerpen.comments || [])}
                </div>
            </div>
        `;
        
        modal.style.display = 'block';
        loadComments(cerpenId);
    } catch (error) {
        console.error('Error opening cerpen:', error);
    }
}

// Format date
function formatDate(dateString) {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('id-ID', options);
}

// Close modal
closeBtn.onclick = function() {
    modal.style.display = 'none';
}

window.onclick = function(event) {
    if (event.target == modal) {
        modal.style.display = 'none';
    }
}

// Comments functionality
async function loadComments(cerpenId) {
    try {
        const response = await fetch(`/api/cerpen/${cerpenId}/comments`);
        const comments = await response.json();
        document.getElementById(`comments-${cerpenId}`).innerHTML = renderComments(comments);
    } catch (error) {
        console.error('Error loading comments:', error);
    }
}

function renderComments(comments) {
    return comments.map(comment => `
        <div class="comment-item">
            <div class="comment-author">${comment.name}</div>
            <div class="comment-date">${formatDate(comment.date)}</div>
            <div class="comment-text">${comment.text}</div>
        </div>
    `).join('');
}

async function addComment(cerpenId) {
    const name = document.getElementById('commentName').value;
    const text = document.getElementById('commentText').value;
    
    if (!name || !text) {
        alert('Harap isi nama dan komentar!');
        return;
    }
    
    try {
        const response = await fetch(`/api/cerpen/${cerpenId}/comments`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ name, text })
        });
        
        if (response.ok) {
            document.getElementById('commentName').value = '';
            document.getElementById('commentText').value = '';
            loadComments(cerpenId);
        }
    } catch (error) {
        console.error('Error adding comment:', error);
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    loadCerpen();
    
    // Real-time comments dengan WebSocket
    const socket = new WebSocket(`ws://${window.location.host}`);
    socket.onmessage = function(event) {
        const data = JSON.parse(event.data);
        if (data.type === 'new_comment') {
            loadComments(data.cerpenId);
        }
    };
});
