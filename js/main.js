// 平滑滚动
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// 导航栏滚动效果
let lastScroll = 0;
const navbar = document.querySelector('.navbar');

window.addEventListener('scroll', () => {
    const currentScroll = window.pageYOffset;
    
    if (currentScroll <= 0) {
        navbar.style.boxShadow = '0 2px 10px rgba(0,0,0,0.1)';
        return;
    }
    
    if (currentScroll > lastScroll) {
        // 向下滚动
        navbar.style.transform = 'translateY(-100%)';
    } else {
        // 向上滚动
        navbar.style.transform = 'translateY(0)';
        navbar.style.boxShadow = '0 4px 20px rgba(0,0,0,0.2)';
    }
    
    lastScroll = currentScroll;
});

// 元素进入视口动画
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
        }
    });
}, observerOptions);

// 观察所有模块卡片
document.addEventListener('DOMContentLoaded', () => {
    const cards = document.querySelectorAll('.module-card, .resource-card, .pipeline-step');
    cards.forEach(card => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(30px)';
        card.style.transition = 'all 0.6s ease';
        observer.observe(card);
    });
});

// 代码复制功能
function createCopyButton() {
    const codeBlocks = document.querySelectorAll('.module-code');
    
    codeBlocks.forEach(block => {
        const button = document.createElement('button');
        button.className = 'copy-btn';
        button.innerHTML = '📋 复制代码';
        button.style.cssText = `
            position: absolute;
            top: 10px;
            right: 10px;
            padding: 0.5rem 1rem;
            background: rgba(255,255,255,0.1);
            color: white;
            border: 1px solid rgba(255,255,255,0.3);
            border-radius: 6px;
            cursor: pointer;
            font-size: 0.85rem;
            transition: all 0.3s;
        `;
        
        block.style.position = 'relative';
        block.appendChild(button);
        
        button.addEventListener('click', async () => {
            const code = block.querySelector('code').textContent;
            try {
                await navigator.clipboard.writeText(code);
                button.innerHTML = '✅ 已复制！';
                button.style.background = 'rgba(16, 185, 129, 0.3)';
                
                setTimeout(() => {
                    button.innerHTML = '📋 复制代码';
                    button.style.background = 'rgba(255,255,255,0.1)';
                }, 2000);
            } catch (err) {
                button.innerHTML = '❌ 复制失败';
                setTimeout(() => {
                    button.innerHTML = '📋 复制代码';
                }, 2000);
            }
        });
        
        button.addEventListener('mouseenter', () => {
            button.style.background = 'rgba(255,255,255,0.2)';
            button.style.transform = 'scale(1.05)';
        });
        
        button.addEventListener('mouseleave', () => {
            if (!button.innerHTML.includes('已复制')) {
                button.style.background = 'rgba(255,255,255,0.1)';
                button.style.transform = 'scale(1)';
            }
        });
    });
}

// 页面加载完成后初始化
window.addEventListener('load', () => {
    createCopyButton();
    
    // 添加加载动画
    document.body.style.opacity = '0';
    setTimeout(() => {
        document.body.style.transition = 'opacity 0.5s';
        document.body.style.opacity = '1';
    }, 100);
});

// 移动端菜单切换
function createMobileMenu() {
    const nav = document.querySelector('.navbar .container');
    const menu = document.querySelector('.nav-menu');
    
    // 创建汉堡菜单按钮
    const menuBtn = document.createElement('button');
    menuBtn.className = 'mobile-menu-btn';
    menuBtn.innerHTML = '☰';
    menuBtn.style.cssText = `
        display: none;
        background: none;
        border: none;
        color: white;
        font-size: 1.5rem;
        cursor: pointer;
        padding: 0.5rem;
    `;
    
    // 在小屏幕上显示
    const mediaQuery = window.matchMedia('(max-width: 768px)');
    
    function handleMenuToggle() {
        if (mediaQuery.matches) {
            menuBtn.style.display = 'block';
            menu.style.display = menu.style.display === 'flex' ? 'none' : 'flex';
        } else {
            menuBtn.style.display = 'none';
            menu.style.display = 'flex';
        }
    }
    
    menuBtn.addEventListener('click', () => {
        menu.style.display = menu.style.display === 'none' ? 'flex' : 'none';
    });
    
    nav.insertBefore(menuBtn, menu);
    mediaQuery.addListener(handleMenuToggle);
    handleMenuToggle();
}

document.addEventListener('DOMContentLoaded', createMobileMenu);

// 统计功能
const stats = {
    pageViews: 0,
    timeOnPage: 0,
    startTime: Date.now()
};

window.addEventListener('beforeunload', () => {
    stats.timeOnPage = Math.floor((Date.now() - stats.startTime) / 1000);
    console.log(`页面停留时间: ${stats.timeOnPage}秒`);
});

// 打印欢迎信息
console.log('%c🎓 欢迎来到病理图像深度学习分析课程！', 'color: #2563eb; font-size: 20px; font-weight: bold;');
console.log('%c📚 探索五大核心模块，掌握前沿技术', 'color: #7c3aed; font-size: 14px;');
console.log('%c⭐ GitHub: https://github.com/yourusername/pathology-dl-course', 'color: #10b981; font-size: 12px;');
