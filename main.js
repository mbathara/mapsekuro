// Main entry point for Maps Sekuro website logic
document.addEventListener('DOMContentLoaded', () => {
    console.log('Maps Sekuro website loaded');

    // --- Navigation & UI Logic ---
    const navLinks = document.querySelectorAll('.nav-menu a');
    const hamburger = document.getElementById('hamburger');
    const navMenu = document.getElementById('nav-menu');

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            const href = link.getAttribute('href');
            navLinks.forEach(l => l.parentElement.classList.remove('active'));
            link.parentElement.classList.add('active');

            if (href && href.startsWith('#')) {
                e.preventDefault();
                const targetId = href.substring(1);
                const targetElement = document.getElementById(targetId);
                if (targetElement) {
                    targetElement.scrollIntoView({ behavior: 'smooth' });
                }
            }

            if (navMenu && navMenu.classList.contains('active')) {
                navMenu.classList.remove('active');
                if (hamburger) {
                    const icon = hamburger.querySelector('i');
                    if (icon) icon.setAttribute('data-lucide', 'menu');
                }
                lucide.createIcons();
            }
        });
    });

    if (hamburger && navMenu) {
        hamburger.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            const icon = hamburger.querySelector('i');
            if (icon) {
                icon.setAttribute('data-lucide', navMenu.classList.contains('active') ? 'x' : 'menu');
            }
            lucide.createIcons();
        });
    }

    // --- Map & CRUD Logic ---
    let map;
    let markers = [];
    let locations = [];

    // Initialize Map
    const initMap = () => {
        const mapContainer = document.getElementById('map-container');
        if (!mapContainer) return;

        // Koordinat Fokus Desa Sekuro
        const sekuroFocus = [-6.5050, 110.6865];
        map = L.map('map-container').setView(sekuroFocus, 14);

        // --- BACK TO STANDARD LEAFLET TILES (OpenStreetMap) ---
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '© OpenStreetMap contributors'
        }).addTo(map);

        // --- BATAS DESA (POLYGON PRESISI SESUAI FOTO) ---
        // Sekuro Barat (Area Pantai Blebak - Mendetail)
        const sekuroBaratCoords = [
            [-6.4955, 110.6550],
            [-6.4925, 110.6650],
            [-6.4950, 110.6750],
            [-6.4980, 110.6820],
            [-6.5020, 110.6860],
            [-6.5120, 110.6800],
            [-6.5100, 110.6700],
            [-6.5100, 110.6650],
            [-6.5050, 110.6550],
            [-6.5000, 110.6540]
        ];

        // Sekuro Timur (Area Krajan - Mendetail)
        const sekuroTimurCoords = [
            [-6.5040, 110.6880],
            [-6.5000, 110.6970],
            [-6.4975, 110.7100],
            [-6.5050, 110.7200],
            [-6.5120, 110.7250],
            [-6.5220, 110.7180],
            [-6.5280, 110.7080],
            [-6.5250, 110.6950],
            [-6.5180, 110.6880],
            [-6.5120, 110.6870]
        ];

        const boundaryStyle = {
            color: "#e63946",   // Merah
            weight: 4,
            fillColor: "#e63946",
            fillOpacity: 0.35,
            dashArray: '8, 8'
        };

        L.polygon(sekuroBaratCoords, boundaryStyle).addTo(map).bindPopup("Wilayah Sekuro Barat");
        L.polygon(sekuroTimurCoords, boundaryStyle).addTo(map).bindPopup("Wilayah Sekuro Timur");

        loadLocations();
        setTimeout(() => map.invalidateSize(), 100);
    };

    // Load Locations
    const loadLocations = async () => {
        const savedData = localStorage.getItem('sekuro_locations');
        if (savedData) {
            locations = JSON.parse(savedData);
        } else {
            try {
                const response = await fetch('database/locations.json');
                locations = await response.json();
                saveToLocalStorage();
            } catch (err) {
                console.error('Error loading initial data:', err);
                locations = [];
            }
        }
        renderData();
    };

    const saveToLocalStorage = () => {
        localStorage.setItem('sekuro_locations', JSON.stringify(locations));
    };

    const renderData = () => {
        renderMarkers();
        renderTable();
    };

    const renderMarkers = () => {
        markers.forEach(m => map.removeLayer(m));
        markers = [];

        const categoryIcons = {
            'Government': 'fa-solid fa-gavel',
            'Tourism': 'fa-solid fa-umbrella-beach',
            'Religious': 'fa-solid fa-mosque',
            'Education': 'fa-solid fa-school',
            'Other': 'fa-solid fa-location-dot'
        };

        locations.forEach(loc => {
            const iconClass = categoryIcons[loc.category] || 'fa-solid fa-map-pin';
            const className = `custom-marker marker-${(loc.category || 'other').toLowerCase()}`;

            const customIcon = L.divIcon({
                className: className,
                html: `
                    <div class="marker-pin"></div>
                    <div class="marker-inner">
                        <i class="${iconClass}"></i>
                    </div>
                `,
                iconSize: [40, 40],
                iconAnchor: [20, 40]
            });

            const marker = L.marker([loc.lat, loc.lng], { icon: customIcon }).addTo(map);
            marker.bindPopup(`<b>${loc.name}</b><br>${loc.category}<br>${loc.description}`);
            markers.push(marker);
        });
    };

    const renderTable = () => {
        const listBody = document.getElementById('location-list');
        if (!listBody) return;
        listBody.innerHTML = '';
        if (locations.length === 0) {
            listBody.innerHTML = '<tr><td colspan="3" style="text-align:center; color:#000;">Belum ada data lokasi.</td></tr>';
            return;
        }
        locations.forEach(loc => {
            const tr = document.createElement('tr');
            const name = loc.name || 'Tanpa Nama';
            const cat = loc.category || 'Lainnya';
            tr.innerHTML = `
                <td style="color: #000 !important; font-weight: 600;">${name}</td>
                <td style="color: #000 !important;">${cat}</td>
                <td class="action-buttons">
                    <button class="btn-edit" onclick="editLocation(${loc.id})">Edit</button>
                    <button class="btn-delete" onclick="deleteLocation(${loc.id})">Del</button>
                </td>
            `;
            listBody.appendChild(tr);
        });
    };

    // Form Handling
    const form = document.getElementById('location-form');
    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const id = document.getElementById('location-id').value;
            const name = document.getElementById('name').value;
            const category = document.getElementById('category').value;
            const coordsInput = document.getElementById('coords').value;
            const description = document.getElementById('description').value;
            const coordsArray = coordsInput.split(',').map(c => parseFloat(c.trim()));
            if (coordsArray.length !== 2 || isNaN(coordsArray[0]) || isNaN(coordsArray[1])) {
                alert('Format koordinat salah. Gunakan format: decimal_lat, decimal_lng');
                return;
            }
            if (id) {
                const index = locations.findIndex(l => l.id == id);
                if (index !== -1) {
                    locations[index] = { id: parseInt(id), name, category, lat: coordsArray[0], lng: coordsArray[1], description };
                }
            } else {
                const newId = locations.length > 0 ? Math.max(...locations.map(l => l.id)) + 1 : 1;
                locations.push({ id: newId, name, category, lat: coordsArray[0], lng: coordsArray[1], description });
            }
            saveToLocalStorage();
            renderData();
            resetForm();
        });
    }

    const resetForm = () => {
        form.reset();
        document.getElementById('location-id').value = '';
        document.getElementById('submit-btn').textContent = 'Simpan Lokasi';
        document.getElementById('cancel-btn').style.display = 'none';
    };

    window.editLocation = (id) => {
        const loc = locations.find(l => l.id == id);
        if (loc) {
            document.getElementById('location-id').value = loc.id;
            document.getElementById('name').value = loc.name;
            document.getElementById('category').value = loc.category;
            document.getElementById('coords').value = `${loc.lat}, ${loc.lng}`;
            document.getElementById('description').value = loc.description;
            document.getElementById('submit-btn').textContent = 'Update Lokasi';
            document.getElementById('cancel-btn').style.display = 'block';
            document.getElementById('manage-locations').scrollIntoView({ behavior: 'smooth' });
        }
    };

    window.deleteLocation = (id) => {
        if (confirm('Apakah Anda yakin ingin menghapus lokasi ini?')) {
            locations = locations.filter(l => l.id != id);
            saveToLocalStorage();
            renderData();
        }
    };

    initMap();

    // --- Scroll to Top Logic ---
    const scrollTopBtn = document.getElementById('scroll-to-top');
    if (scrollTopBtn) {
        window.addEventListener('scroll', () => {
            if (window.pageYOffset > 300) {
                scrollTopBtn.classList.add('show');
            } else {
                scrollTopBtn.classList.remove('show');
            }
        });

        scrollTopBtn.addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }

    if (typeof lucide !== 'undefined') lucide.createIcons();
});
