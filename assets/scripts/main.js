// Encapsulate all logic in an App object
const App = {
    // --- STATE MANAGEMENT ---
    data: {}, // Will be populated from appData.json
    state: {
        currentPage: 'home',
        isLoggedIn: false,
        currentSlide: 0,
        searchQuery: ''
    },
    slideshowInterval: null,

    // --- INITIALIZATION ---
    async init() {
        await this.loadData();
        // If data loading fails, the function will display an error and stop.
        if (!this.data) return; 

        this.setupEventListeners();
        this.loadStateFromLocalStorage();
        this.updateAuthUI();
        this.navigateTo(this.state.currentPage || 'home');
        
        document.getElementById('current-year').textContent = new Date().getFullYear();
    },

    /**
     * Loads data from the appData.json file using the Fetch API.
     * This method is asynchronous and requires the page to be served by a web server.
     */
    async loadData() {
        try {
            // CORRECTED: Path now points to the 'data' folder
            const response = await fetch('data/appData.json');
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            this.data = await response.json();

        } catch (error) {
            console.error("Could not load or parse appData.json:", error);
            const mainContent = document.getElementById('main-content');
            mainContent.innerHTML = `
                <div class="text-center p-8 md:p-12 max-w-3xl mx-auto">
                    <div class="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg relative" role="alert">
                        <strong class="font-bold text-lg block">Application Error!</strong>
                        <span class="block sm:inline text-base mt-2">Could not load required application data from appData.json.</span>
                        <p class="mt-2 text-left text-sm">
                            Please ensure the file exists at the correct path ('data/appData.json') and the application is running on a web server (e.g., VS Code Live Server).
                        </p>
                         <p class="mt-2 text-left text-xs">
                            <i>Error details have been logged to the developer console (F12).</i>
                        </p>
                    </div>
                </div>`;
            this.data = null; // Ensure the rest of the app doesn't run
        }
    },
    
    setupEventListeners() {
        // Desktop and Mobile Nav Links
        document.querySelectorAll('.nav-link, #logo-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = e.currentTarget.dataset.page || 'home';
                this.navigateTo(page);
                // Close mobile menu on navigation
                document.getElementById('nav-list').classList.add('hidden');
            });
        });

        // Footer Nav Links
        document.querySelectorAll('.nav-link-footer').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = e.currentTarget.dataset.page;
                this.navigateTo(page);
            });
        });

        // Mobile Menu Toggle
        document.getElementById('menu-button').addEventListener('click', () => {
            document.getElementById('nav-list').classList.toggle('hidden');
        });

        // Modal Events
        document.getElementById('closeModal').addEventListener('click', () => this.closeModal());
        document.getElementById('modal-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveItem();
        });
        window.addEventListener('click', (event) => {
            if (event.target == document.getElementById('contentModal')) {
                this.closeModal();
            }
        });
    },

    // --- DATA PERSISTENCE (LocalStorage) ---
    saveStateToLocalStorage() {
        localStorage.setItem('vision2030_page', this.state.currentPage);
        localStorage.setItem('isLoggedIn', this.state.isLoggedIn);
    },
    
    loadStateFromLocalStorage() {
        const savedPage = localStorage.getItem('vision2030_page');
        if (savedPage) {
            this.state.currentPage = savedPage;
        }
        this.state.isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    },

    // --- AUTHENTICATION (Simulated) ---
    login() {
        this.state.isLoggedIn = true;
        this.saveStateToLocalStorage();
        this.updateAuthUI();
        this.rerenderCurrentPage();
    },

    logout() {
        this.state.isLoggedIn = false;
        this.saveStateToLocalStorage();
        this.updateAuthUI();
        this.rerenderCurrentPage();
    },

    updateAuthUI() {
        const authSection = document.getElementById('auth-section');
        const mobileAuthSection = document.getElementById('mobile-auth-section');

        let authHTML;
        if (this.state.isLoggedIn) {
            authHTML = `<span class="hidden lg:inline mr-2 text-white">Admin</span><button onclick="App.logout()" class="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded transition-colors">Logout</button>`;
        } else {
            authHTML = `<button onclick="App.login()" class="bg-yellow-400 hover:bg-yellow-500 text-black font-bold py-2 px-4 rounded transition-colors">Admin Login</button>`;
        }
        authSection.innerHTML = authHTML;
        mobileAuthSection.innerHTML = authHTML;
    },
    
    // --- NAVIGATION & RENDERING ---
    navigateTo(page) {
        this.state.currentPage = page;
        this.state.searchQuery = ''; // Reset search on page change
        this.saveStateToLocalStorage();
        const mainContent = document.getElementById('main-content');
        
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
            if(link.dataset.page === page) {
                link.classList.add('active');
            }
        });

        if (this.slideshowInterval) clearInterval(this.slideshowInterval);
        
        mainContent.classList.add('opacity-0');
        setTimeout(() => {
            switch (page) {
                case 'home': mainContent.innerHTML = this.renderHomePage(); this.initSlideshow(); break;
                case 'overview': mainContent.innerHTML = this.renderOverviewPage(); break;
                case 'programs': mainContent.innerHTML = this.renderGridPage('Development Programs', 'programs', this.data.programs, this.renderProgramCard); break;
                case 'sectors': mainContent.innerHTML = this.renderGridPage('Key Economic Sectors', 'sectors', this.data.sectors, this.renderSectorCard); break;
                case 'projects': mainContent.innerHTML = this.renderGridPage('Flagship Projects', 'projects', this.data.projects, this.renderProjectCard); break;
                case 'news': mainContent.innerHTML = this.renderGridPage('Latest News & Updates', 'news', this.data.news, this.renderNewsCard); break;
                case 'resources': mainContent.innerHTML = this.renderGridPage('Documents & Resources', 'resources', this.data.resources, this.renderResourceCard); break;
                default: mainContent.innerHTML = this.renderHomePage(); this.initSlideshow();
            }
            mainContent.classList.remove('opacity-0');
            window.scrollTo(0, 0);
        }, 200);
    },
    
    rerenderCurrentPage() {
        const page = this.state.currentPage;
        const mainContent = document.getElementById('main-content');
        
        let newContent = '';
        switch (page) {
            case 'home': this.navigateTo('home'); break; // Home page doesn't just re-render
            case 'overview': newContent = this.renderOverviewPage(); break;
            case 'programs': newContent = this.renderGridPage('Development Programs', 'programs', this.data.programs, this.renderProgramCard); break;
            case 'sectors': newContent = this.renderGridPage('Key Economic Sectors', 'sectors', this.data.sectors, this.renderSectorCard); break;
            case 'projects': newContent = this.renderGridPage('Flagship Projects', 'projects', this.data.projects, this.renderProjectCard); break;
            case 'news': newContent = this.renderGridPage('Latest News & Updates', 'news', this.data.news, this.renderNewsCard); break;
            case 'resources': newContent = this.renderGridPage('Documents & Resources', 'resources', this.data.resources, this.renderResourceCard); break;
            default: this.navigateTo(this.state.currentPage); return;
        }
        mainContent.innerHTML = newContent;
    },

    // --- PAGE RENDERERS ---
    renderHomePage() {
        const slides = this.data.programs.map((program, index) => ({
            img: program.image,
            title: program.title,
            subtitle: program.outcomes,
            active: index === 0
        }));

        return `
            <section class="hero-slideshow" id="hero-slideshow">
                ${slides.map(slide => `
                    <div class="hero-slide ${slide.active ? 'active' : ''}" style="background-image: url('${slide.img}');">
                        <div class="hero-overlay"></div>
                        <div class="hero-content flex flex-col items-center justify-center h-full">
                            <h2 class="text-4xl md:text-6xl font-extrabold mb-4 animate-fade-in-down">${slide.title}</h2>
                            <p class="text-lg md:text-2xl animate-fade-in-up max-w-5xl">${slide.subtitle}</p>
                        </div>
                    </div>
                `).join('')}
            </section>
            <div class="container mx-auto px-4 py-16">
                ${this.renderKpiSection()}
                ${this.renderOverviewPage(true)}
            </div>
        `;
    },

    renderKpiSection() {
        return `
            <section class="mb-16">
                <h2 class="text-3xl md:text-4xl font-bold text-center mb-4">Key Performance Indicators</h2>
                <p class="text-center text-lg text-gray-600 dark:text-gray-400 max-w-4xl mx-auto mb-12">Tracking our progress towards the goals of Vision 2030 and its enabling strategies.</p>
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                    ${this.data.kpis.map(kpi => {
                        const percentage = (kpi.current / kpi.value) * 100;
                        return `
                        <div class="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md flex flex-col">
                            <h4 class="font-semibold text-gray-700 dark:text-gray-300">${kpi.title}</h4>
                            <p class="text-3xl font-bold my-2">${kpi.current.toLocaleString()} <span class="text-lg font-medium text-gray-500">${kpi.unit}</span></p>
                            <div class="progress-bar mt-auto">
                                <div class="progress-bar-fill" style="width: ${percentage > 100 ? 100 : percentage}%;"></div>
                            </div>
                            <p class="text-xs text-gray-500 dark:text-gray-400 mt-2">${kpi.description}</p>
                        </div>
                        `;
                    }).join('')}
                </div>
            </section>
        `;
    },
    
    renderOverviewPage(isHomePage = false) {
        const title = isHomePage 
            ? '<h2 class="text-3xl md:text-4xl font-bold text-center mb-4">The Path to Prosperity</h2>' 
            : '<h2 class="text-3xl md:text-4xl font-bold text-center mb-4">Vision Overview</h2>';
        
        const timelineItems = this.data.programs.map((program, index) => {
            const position = index % 2 === 0 ? 'left' : 'right';
            return `
                <div class="timeline-container ${position}">
                    <div class="timeline-content">
                        <h3 class="text-xl font-bold">${program.title}</h3>
                        <p class="text-sm text-gray-500 dark:text-gray-300 mb-2">${program.period}</p>
                        <p>${program.description}</p>
                    </div>
                </div>
            `;
        }).join('');

        return `
            <section class="content-section ${isHomePage ? '' : 'container mx-auto px-4 py-16'}">
                ${title}
                <p class="text-center text-lg text-gray-600 dark:text-gray-400 max-w-4xl mx-auto mb-12">Zimbabwe's journey towards Vision 2030 is implemented through strategic development plans. The <strong>Transitional Stabilisation Programme (TSP)</strong> stabilized the economy. Building on this, the <strong>National Development Strategy 1 (NDS1)</strong> is prioritizing economic growth. <strong>NDS2</strong> will follow, continuing the trajectory towards our national goals.</p>
                
                <div class="timeline">
                    ${timelineItems}
                </div>
            </section>
        `;
    },
    
    renderGridPage(title, type, items, renderer) {
        const addButton = this.state.isLoggedIn ? `<button class="bg-yellow-400 hover:bg-yellow-500 text-black font-bold py-2 px-4 rounded" onclick="App.openModalForNew('${type}')">+ Add New</button>` : '';
        
        const filteredItems = items.filter(item => 
            item.title.toLowerCase().includes(this.state.searchQuery.toLowerCase()) ||
            (item.description && item.description.toLowerCase().includes(this.state.searchQuery.toLowerCase())) ||
            (item.category && item.category.toLowerCase().includes(this.state.searchQuery.toLowerCase()))
        );

        const gridContent = filteredItems.length > 0 
            ? filteredItems.map(item => renderer.call(this, item)).join('')
            : `<p class="col-span-full text-center text-gray-500 dark:text-gray-400 py-12">No items match your search.</p>`;

        return `
            <section class="container mx-auto px-4 py-16">
                <div class="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
                   <h2 class="text-3xl md:text-4xl font-bold">${title}</h2>
                   ${addButton}
                </div>
                <div class="search-container">
                    <i class="fas fa-search search-icon"></i>
                    <input type="text" id="search-input" class="search-input" placeholder="Search for ${title.toLowerCase()}..." value="${this.state.searchQuery}" oninput="App.handleSearch(this.value)">
                </div>
                <div id="grid-container" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    ${gridContent}
                </div>
            </section>
        `;
    },
    
    // --- CARD RENDERERS ---
    renderAdminControls(type, id) {
        if (!this.state.isLoggedIn) return '';
        return `
            <div class="admin-controls">
                <button onclick="App.openModalForEdit('${type}', '${id}')" aria-label="Edit Item">✏️</button>
                <button onclick="App.deleteItem('${type}', '${id}')" aria-label="Delete Item">🗑️</button>
            </div>
        `;
    },

    renderProgramCard(program) {
        return `
            <div class="card">
                ${this.renderAdminControls('programs', program.id)}
                <img src="${program.image}" alt="${program.title}" class="card-image">
                <div class="card-content">
                    <span class="card-period">${program.period}</span>
                    <h3 class="text-2xl font-bold mt-2 mb-1">${program.title}</h3>
                    <p class="text-gray-600 dark:text-gray-400 mb-4 text-sm">${program.description}</p>
                    <h4 class="font-semibold mb-2 text-gray-800 dark:text-gray-200">Key Areas:</h4>
                    <ul class="card-details-list">
                        ${program.details.map(detail => `<li>${detail}</li>`).join('')}
                    </ul>
                    <div class="mt-auto pt-4 border-t border-gray-200 dark:border-gray-700">
                        <h4 class="font-semibold text-sm">Primary Outcome:</h4>
                        <p class="text-xs text-gray-500 dark:text-gray-400">${program.outcomes}</p>
                    </div>
                </div>
            </div>`;
    },
    renderSectorCard(sector) {
        return `
            <div class="card">
                ${this.renderAdminControls('sectors', sector.id)}
                <img src="${sector.image}" alt="${sector.title}" class="card-image">
                <div class="card-content">
                    <h3 class="text-2xl font-bold mb-2">${sector.title}</h3>
                    <p class="text-gray-600 dark:text-gray-400 mb-4 text-sm">${sector.description}</p>
                    <h4 class="font-semibold mb-2 mt-auto text-gray-800 dark:text-gray-200">Key Initiatives:</h4>
                    <ul class="card-details-list">
                        ${sector.details.map(detail => `<li>${detail}</li>`).join('')}
                    </ul>
                </div>
            </div>`;
    },
    renderProjectCard(project) {
        const statusClass = {
            "Planned": "status-planned",
            "In Progress": "status-in-progress",
            "Ongoing": "status-ongoing",
            "Completed": "status-completed"
        }[project.status] || "status-planned";

        return `
            <div class="card">
                ${this.renderAdminControls('projects', project.id)}
                <img src="${project.image}" alt="${project.title}" class="card-image">
                <div class="card-content">
                    <div class="flex justify-between items-start mb-2">
                        <span class="text-sm font-bold text-blue-500 uppercase">${project.category}</span>
                        <span class="status-badge ${statusClass}">${project.status}</span>
                    </div>
                    <h3 class="text-2xl font-bold mb-2">${project.title}</h3>
                    <p class="text-gray-600 dark:text-gray-400 mb-4 text-sm">${project.description}</p>
                    <h4 class="font-semibold mb-2 mt-auto text-gray-800 dark:text-gray-200">Project Highlights:</h4>
                     <ul class="card-details-list">
                        ${project.details.map(detail => `<li>${detail}</li>`).join('')}
                    </ul>
                </div>
            </div>`;
    },
    renderNewsCard(newsItem) {
        return `
            <div class="card">
                ${this.renderAdminControls('news', newsItem.id)}
                <img src="${newsItem.image}" alt="${newsItem.title}" class="card-image">
                <div class="card-content">
                    <span class="card-period">${newsItem.date}</span>
                    <h3 class="text-2xl font-bold mt-2 mb-3">${newsItem.title}</h3>
                    <p class="text-gray-600 dark:text-gray-400">${newsItem.description}</p>
                    <a href="#" class="card-download">Read More <i class="fas fa-arrow-right ml-1"></i></a>
                </div>
            </div>`;
    },
    renderResourceCard(resource) {
        return `
            <div class="card">
                ${this.renderAdminControls('resources', resource.id)}
                <div class="p-6 flex flex-col h-full">
                     <div class="flex items-center mb-4">
                        <div class="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center text-green-600 dark:text-green-300 flex-shrink-0">
                            <i class="fas fa-file-alt text-xl"></i>
                        </div>
                        <div class="ml-4">
                            <h3 class="text-xl font-bold">${resource.title}</h3>
                            <p class="text-sm text-gray-500 dark:text-gray-400">${resource.period}</p>
                        </div>
                    </div>
                    <p class="text-gray-600 dark:text-gray-400 mb-4 flex-grow">${resource.description}</p>
                    <a href="${resource.downloadLink}" class="card-download">Download ${resource.fileType} (${resource.fileSize}) <i class="fas fa-download ml-1"></i></a>
                </div>
            </div>`;
    },

    // --- UI HELPERS ---
    initSlideshow() {
        const slides = document.querySelectorAll('.hero-slide');
        if (slides.length === 0) return;
        this.state.currentSlide = 0;
        
        const showNextSlide = () => {
            if (document.querySelectorAll('.hero-slide').length < 2) return;
            slides[this.state.currentSlide].classList.remove('active');
            this.state.currentSlide = (this.state.currentSlide + 1) % slides.length;
            slides[this.state.currentSlide].classList.add('active');
        };

        this.slideshowInterval = setInterval(showNextSlide, 5000);
    },

    handleSearch(query) {
        this.state.searchQuery = query;
        this.rerenderCurrentPage();
        setTimeout(() => {
            const searchInput = document.getElementById('search-input');
            if (searchInput) {
                searchInput.focus();
                searchInput.setSelectionRange(query.length, query.length);
            }
        }, 0);
    },
    
    // --- MODAL & CRUD ---
    openModal() { document.getElementById('contentModal').classList.remove('hidden'); },
    closeModal() { document.getElementById('contentModal').classList.add('hidden'); document.getElementById('modal-form').reset(); },
    
    openModalForNew(type) {
        document.getElementById('modal-title').textContent = `Add New ${type.slice(0, -1)}`;
        document.getElementById('modal-form').reset();
        document.getElementById('edit-id').value = '';
        document.getElementById('edit-type').value = type;
        this.toggleModalFields(type);
        this.openModal();
    },
    
    openModalForEdit(type, id) {
        const item = this.data[type].find(i => i.id === id);
        if (!item) return;

        document.getElementById('modal-title').textContent = `Edit ${item.title}`;
        document.getElementById('edit-id').value = id;
        document.getElementById('edit-type').value = type;
        
        document.getElementById('title').value = item.title || '';
        document.getElementById('description').value = item.description || '';
        document.getElementById('image').value = item.image || '';
        document.getElementById('details').value = item.details ? item.details.join('; ') : '';
        document.getElementById('period').value = item.period || item.date || '';
        document.getElementById('category').value = item.category || '';
        document.getElementById('status').value = item.status || 'Planned';
        document.getElementById('fileType').value = item.fileType || '';
        document.getElementById('fileSize').value = item.fileSize || '';
        document.getElementById('downloadLink').value = item.downloadLink || '#';

        this.toggleModalFields(type);
        this.openModal();
    },

    toggleModalFields(type) {
        const show = (elementId, condition) => {
            document.getElementById(elementId).style.display = condition ? 'block' : 'none';
        };
        show('details-group', ['programs', 'sectors', 'projects'].includes(type));
        show('period-group', ['programs', 'news', 'resources'].includes(type));
        show('category-group', type === 'projects');
        show('status-group', type === 'projects');
        show('file-group', type === 'resources');
    },
    
    saveItem() {
        const id = document.getElementById('edit-id').value;
        const type = document.getElementById('edit-type').value;
        
        const newItemData = {
            title: document.getElementById('title').value,
            description: document.getElementById('description').value,
            image: document.getElementById('image').value || 'https://images.unsplash.com/photo-1547553020-4a6a19cce3d8?w=400',
            details: document.getElementById('details').value.split(';').map(s => s.trim()).filter(Boolean)
        };

        if (['programs', 'news', 'resources'].includes(type)) {
            const period = document.getElementById('period').value;
            newItemData.period = period;
            if (type === 'news') newItemData.date = period;
        }
        if (type === 'projects') {
            newItemData.category = document.getElementById('category').value;
            newItemData.status = document.getElementById('status').value;
        }
        if (type === 'resources') {
            newItemData.fileType = document.getElementById('fileType').value;
            newItemData.fileSize = document.getElementById('fileSize').value;
            newItemData.downloadLink = document.getElementById('downloadLink').value;
        }

        if (id) {
            const itemIndex = this.data[type].findIndex(i => i.id === id);
            if (itemIndex > -1) {
                this.data[type][itemIndex] = { ...this.data[type][itemIndex], ...newItemData };
            }
        } else {
            newItemData.id = type + Date.now();
            this.data[type].push(newItemData);
        }

        this.closeModal();
        this.rerenderCurrentPage();
    },
    
    deleteItem(type, id) {
        if (confirm('Are you sure you want to delete this item? This action cannot be undone and will be reverted on page refresh.')) {
            this.data[type] = this.data[type].filter(i => i.id !== id);
            this.rerenderCurrentPage();
        }
    }
};

// Initialize the application when the DOM is fully loaded
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});