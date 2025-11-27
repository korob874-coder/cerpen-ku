const ADMIN_PASSWORD = "admin123"; // Ganti dengan password yang aman

document.getElementById('loginForm').addEventListener('submit', function(e) {
    e.preventDefault();
    const password = document.getElementById('password').value;
    
    if (password === ADMIN_PASSWORD) {
        document.getElementById('loginForm').style.display = 'none';
        document.getElementById('adminPanel').style.display = 'block';
    } else {
        alert('Password salah!');
    }
});

document.getElementById('cerpenForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const formData = new FormData();
    formData.append('title', document.getElementById('title').value);
    formData.append('genre', document.getElementById('genre').value);
    formData.append('content', document.getElementById('content').value);
    formData.append('image', document.getElementById('image').files[0]);
    
    try {
        const response = await fetch('/api/cerpen', {
            method: 'POST',
            body: formData
        });
        
        if (response.ok) {
            alert('Cerpen berhasil ditambahkan!');
            document.getElementById('cerpenForm').reset();
        } else {
            alert('Error menambahkan cerpen');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error menambahkan cerpen');
    }
});
