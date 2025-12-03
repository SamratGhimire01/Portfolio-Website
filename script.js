document.addEventListener('DOMContentLoaded', function() {
  
  // --- 1. GLOBAL NAVIGATION (Works on all pages) ---
  const menuIcon = document.querySelector('#menu-icon');
  const navbar = document.querySelector('.navbar');

  if (menuIcon && navbar) {
    menuIcon.addEventListener('click', () => {
      navbar.classList.toggle('active');
    });
    
    navbar.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        navbar.classList.remove('active');
      });
    });
  }

  // --- 2. HOME PAGE LOGIC ONLY ---
  // We check if 'homeProjectsGrid' exists. If it does, we are on index.html
  if (document.getElementById('homeProjectsGrid')) {
    initHomePage();
  }

  // --- 3. BLOG PAGE PREVIEW ONLY ---
  if (document.getElementById('blogPreviewGrid')) {
    initBlogPreview();
  }
});

// Function to handle Home Page Projects
function initHomePage() {
  let homeProjects = []; // Use a local variable so it doesn't conflict with projects.html

  // Load Data
  const saved = localStorage.getItem('portfolioProjects');
  if (saved) {
    homeProjects = JSON.parse(saved);
  } else {
    // Fallback data if localstorage is empty
    homeProjects = [
      { 
            id: 3, 
            category: 'design', 
            title: 'BookRecycle Nepal', 
            image: 'project1.png', 
            videoUrl: '', 
            shortDesc: 'E-commerce platform for buying and selling used books.', 
            fullDesc: 'Comprehensive front-end prototype for an e-commerce platform that solves the problem of expensive educational materials and paper waste in Nepal.', 
            technologies: ['HTML', 'CSS', 'JavaScript'], 
            tags: ['E-commerce', 'Social Impact', 'Web'], 
            featured: true, 
            demoUrl: 'https://codesandbox.io/p/sandbox/github/SamratGhimire01/Book_Recycle_Nepal?file=%2Findex.html' 
        },

        // 4. SVerdict
        { 
            id: 4, 
            category: 'design', 
            title: 'SVerdict', 
            image: 'project5.png', 
            videoUrl: '', 
            shortDesc: 'Community-driven product review hub.', 
            fullDesc: 'A platform dedicated to informed decision making. It helps users know the review of their desired products before buying. Users can also contribute by giving their own reviews on products they have used.', 
            technologies: ['Web Dev', 'Database', 'UI Design'], 
            tags: ['Reviews', 'Community', 'Platform'], 
            featured: false, 
            demoUrl: 'https://www.figma.com/design/Mblt0XV0ec2PRm2ndMVewl/REVIEW-APP-AND-WEB?node-id=1-3576&t=LqVjU0npcLxzl2T2-1' 
        },

        // 5. Rock, Paper, Scissors Game
        { 
            id: 5, 
            category: 'ai-ml', 
            title: 'Rock, Paper, Scissors', 
            image: 'project4.png', 
            videoUrl: '', 
            shortDesc: 'Python console game with random AI logic.', 
            fullDesc: 'A classic hand game implemented in Python. Features include user input validation, random AI choice generation, and real-time score tracking. Built for console play with clean, readable, and efficient code.', 
            technologies: ['Python', 'Game Logic', 'Random Module'], 
            tags: ['Python', 'Game Dev', 'Beginner'], 
            featured: false, 
            demoUrl: 'https://github.com/SamratGhimire01/Project_-Rock_Paper_Scissors-' 
        }
    ];
  }

  // Render
  const grid = document.getElementById('homeProjectsGrid');
  if (grid) {
    const topProjects = homeProjects.filter(p => p.featured).slice(0, 3);
    // If not enough featured, fill with others
    if (topProjects.length < 3) {
      const others = homeProjects.filter(p => !p.featured).slice(0, 3 - topProjects.length);
      topProjects.push(...others);
    }

    grid.innerHTML = topProjects.map(project => `
      <div class="home-project-card" onclick="window.location.href='projects.html#${project.id}'">
        <div class="home-project-image-container">
          <span class="project-category ${project.category === 'ai-ml' ? 'category-ai' : 'category-design'}">
            ${project.category === 'ai-ml' ? 'AI/ML' : 'Design'}
          </span>
          <img src="${project.image}" alt="${project.title}" class="home-project-image" onerror="this.src='https://via.placeholder.com/800x400?text=Project'">
        </div>
        <div class="home-project-content">
          <h3 class="home-project-title">${project.title}</h3>
          <p class="home-project-description">${project.shortDesc}</p>
          <div class="home-project-tags">
            ${project.technologies.map(tech => `<span class="home-project-tag">${tech}</span>`).join('')}
          </div>
        </div>
      </div>
    `).join('');
  }
}

// Function to handle Blog Preview
function initBlogPreview() {
  let homeBlogs = [];
  const saved = localStorage.getItem('portfolioBlogs');
  
  if (saved) {
    homeBlogs = JSON.parse(saved);
  } else {
    homeBlogs = [
      {
        id: 1,
        title: "My Journey into Data Science",
        image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71",
        excerpt: "Why I transitioned from Web Development to AI/ML.",
        content: "Web development gave me a strong foundation in programming logic, but my curiosity for patterns and predictions led me to Data Science. I am currently mastering Python libraries like Pandas and Scikit-learn...",
        tags: ["Career", "AI/ML"],
        date: "Dec 3, 2025"
      },
      {
        id: 2,
        title: "Understanding Neural Networks",
        image: "https://images.unsplash.com/photo-1507413245164-6160d8298b31",
        excerpt: "A beginner's guide to how machines learn.",
        content: "Neural networks are inspired by the human brain. In this post, I explain the basics of neurons, weights, and biases in a way that anyone can understand...",
        tags: ["AI", "Tutorial"],
        date: "Nov 20, 2025"
      }];
  }

  const grid = document.getElementById('blogPreviewGrid');
  if (grid) {
    grid.innerHTML = homeBlogs.slice(0, 3).map(blog => `
      <div class="blog-card" onclick="window.location.href='blog.html'">
        <img src="${blog.image}" alt="${blog.title}" class="blog-image" onerror="this.src='https://via.placeholder.com/800x400?text=Blog'">
        <div class="blog-content">
          <div class="blog-date">${blog.date}</div>
          <h3 class="blog-title">${blog.title}</h3>
          <p class="blog-excerpt">${blog.excerpt}</p>
          <div class="blog-tags">
            ${blog.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}
          </div>
        </div>
      </div>
    `).join('');
  }
}