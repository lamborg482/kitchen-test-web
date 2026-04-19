(function() {
    // ========== SMART HEADER (скрытие при скролле вниз) ==========
    const header = document.querySelector('header');
    const main = document.querySelector('main');
    let lastScrollTop = 0;
    let ticking = false;
    let headerHeight = header.offsetHeight;

    // Функция обновления отступа (чтобы контент не прыгал)
    function updateHeaderOffset() {
        headerHeight = header.offsetHeight;
        main.style.paddingTop = headerHeight + 'px';
    }

    // Обновляем отступ при загрузке и ресайзе
    updateHeaderOffset();
    window.addEventListener('resize', () => {
        updateHeaderOffset();
        // также обновляем метрики слайдера, если нужно
        if (typeof updateMetrics === 'function') updateMetrics();
    });

    // Обработчик скролла с requestAnimationFrame для плавности
    window.addEventListener('scroll', () => {
        if (!ticking) {
            requestAnimationFrame(() => {
                const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
                // Прокрутка вниз (scrollTop > lastScrollTop) и не в самом верху
                if (scrollTop > lastScrollTop && scrollTop > headerHeight) {
                    // Скрываем шапку
                    header.classList.add('header-hidden');
                } else if (scrollTop < lastScrollTop) {
                    // Прокрутка вверх – показываем шапку
                    header.classList.remove('header-hidden');
                }
                // Если достигли самого верха – обязательно показываем
                if (scrollTop <= 10) {
                    header.classList.remove('header-hidden');
                }
                lastScrollTop = scrollTop <= 0 ? 0 : scrollTop;
                ticking = false;
            });
            ticking = true;
        }
    });

    // ========== СЛАЙДЕР ==========
    const originalCount = 9;
    let slidesData = [];
    for (let i = 1; i <= originalCount; i++) {
        slidesData.push(`style/img/slider-${i}.png`);
    }

    const clonesCount = 3;
    let extendedSlides = [];
    for (let i = originalCount - clonesCount; i < originalCount; i++) {
        extendedSlides.push(slidesData[i]);
    }
    extendedSlides.push(...slidesData);
    for (let i = 0; i < clonesCount; i++) {
        extendedSlides.push(slidesData[i]);
    }

    const totalExtended = extendedSlides.length;
    const track = document.getElementById('sliderTrack');
    const dotsContainer = document.getElementById('dotsContainer');
    const prevBtn = document.getElementById('prevSlide');
    const nextBtn = document.getElementById('nextSlide');

    let currentVirtualIndex = clonesCount;
    let slidesPerView = 3;
    let maxVirtualIndex = totalExtended - slidesPerView;
    let touchStartX = 0, touchEndX = 0;

    function buildSlides() {
        track.innerHTML = '';
        extendedSlides.forEach((src, idx) => {
            const slideDiv = document.createElement('div');
            slideDiv.className = 'slide';
            slideDiv.innerHTML = `<div class="slide-inner"><img src="${src}" alt="Фото галереи ${(idx % originalCount) + 1}" loading="lazy"></div>`;
            track.appendChild(slideDiv);
        });
    }

    function getRealFirstIndex() {
        let realIndex = (currentVirtualIndex - clonesCount + originalCount) % originalCount;
        if (realIndex < 0) realIndex += originalCount;
        return realIndex % originalCount;
    }

    function updateDots() {
        const realFirst = getRealFirstIndex();
        const dots = document.querySelectorAll('.dot');
        dots.forEach((dot, i) => {
            if (i === realFirst) dot.classList.add('active');
            else dot.classList.remove('active');
        });
    }

    function applyTransform() {
        if (!track) return;
        const percentShift = - (currentVirtualIndex * (100 / slidesPerView));
        track.style.transform = `translateX(${percentShift}%)`;
    }

    function goToVirtualIndex(newVirtualIndex, withAnimation = true) {
        if (newVirtualIndex < 0) newVirtualIndex = 0;
        if (newVirtualIndex > maxVirtualIndex) newVirtualIndex = maxVirtualIndex;
        if (newVirtualIndex === currentVirtualIndex) return;
        currentVirtualIndex = newVirtualIndex;
        applyTransform();
        updateDots();
        if (withAnimation) {
            setTimeout(() => { checkAndJump(); }, 400);
        } else {
            checkAndJump();
        }
    }

    function checkAndJump() {
        if (currentVirtualIndex < clonesCount) {
            const newVirtual = currentVirtualIndex + originalCount;
            currentVirtualIndex = newVirtual;
            track.style.transition = 'none';
            applyTransform();
            void track.offsetHeight;
            track.style.transition = '';
            updateDots();
        } else if (currentVirtualIndex > totalExtended - clonesCount - slidesPerView) {
            const newVirtual = currentVirtualIndex - originalCount;
            currentVirtualIndex = newVirtual;
            track.style.transition = 'none';
            applyTransform();
            void track.offsetHeight;
            track.style.transition = '';
            updateDots();
        }
    }

    function updateMetrics() {
        const width = window.innerWidth;
        slidesPerView = width >= 769 ? 3 : 1;
        maxVirtualIndex = totalExtended - slidesPerView;
        if (currentVirtualIndex > maxVirtualIndex) currentVirtualIndex = maxVirtualIndex;
        if (currentVirtualIndex < 0) currentVirtualIndex = 0;
        applyTransform();
        updateDots();
    }

    function nextSlide() {
        if (currentVirtualIndex < maxVirtualIndex) {
            goToVirtualIndex(currentVirtualIndex + 1, true);
        } else {
            goToVirtualIndex(clonesCount, true);
        }
    }

    function prevSlide() {
        if (currentVirtualIndex > 0) {
            goToVirtualIndex(currentVirtualIndex - 1, true);
        } else {
            goToVirtualIndex(totalExtended - clonesCount - slidesPerView, true);
        }
    }

    function buildDots() {
        dotsContainer.innerHTML = '';
        for (let i = 0; i < originalCount; i++) {
            const dot = document.createElement('div');
            dot.classList.add('dot');
            dot.addEventListener('click', () => {
                let targetVirtual = clonesCount + i;
                if (targetVirtual > maxVirtualIndex) targetVirtual = maxVirtualIndex;
                goToVirtualIndex(targetVirtual, true);
            });
            dotsContainer.appendChild(dot);
        }
        updateDots();
    }

    function initTouchEvents() {
        const sliderViewport = document.querySelector('.slider-viewport');
        if (!sliderViewport) return;
        sliderViewport.addEventListener('touchstart', (e) => {
            touchStartX = e.changedTouches[0].screenX;
        }, { passive: true });
        sliderViewport.addEventListener('touchend', (e) => {
            touchEndX = e.changedTouches[0].screenX;
            const delta = touchEndX - touchStartX;
            if (Math.abs(delta) > 50) {
                if (delta > 0) prevSlide();
                else nextSlide();
            }
        });
    }

    function initSlider() {
        buildSlides();
        buildDots();
        updateMetrics();
        initTouchEvents();
        window.addEventListener('resize', () => { updateMetrics(); });
        if (prevBtn) prevBtn.addEventListener('click', prevSlide);
        if (nextBtn) nextBtn.addEventListener('click', nextSlide);
    }
    initSlider();

    // ========== АККОРДЕОН ==========
    const accordionItems = document.querySelectorAll('.accordion-item');
    accordionItems.forEach(item => {
        const headerEl = item.querySelector('.accordion-header');
        headerEl.addEventListener('click', () => {
            item.classList.toggle('active');
        });
    });

    // ========== ФОРМА И МОДАЛКА ==========
    const form = document.getElementById('bookingForm');
    const firstName = document.getElementById('firstName');
    const lastName = document.getElementById('lastName');
    const email = document.getElementById('email');
    const phone = document.getElementById('phone');
    const firstNameErr = document.getElementById('firstNameError');
    const lastNameErr = document.getElementById('lastNameError');
    const emailErr = document.getElementById('emailError');
    const phoneErr = document.getElementById('phoneError');
    const modal = document.getElementById('successModal');
    const closeModalBtn = document.getElementById('closeModalBtn');

    function validateEmail(emailStr) {
        return /^[^\s@]+@([^\s@.,]+\.)+[^\s@.,]{2,}$/.test(emailStr);
    }
    function validatePhone(phoneStr) {
        const digits = phoneStr.replace(/[\s+\-()]/g, '');
        return digits.length >= 10 && /^[\d+]+$/.test(digits);
    }
    function clearErrors() {
        firstNameErr.textContent = '';
        lastNameErr.textContent = '';
        emailErr.textContent = '';
        phoneErr.textContent = '';
    }
    function showFieldError(field, message) {
        if (field === 'firstName') firstNameErr.textContent = message;
        if (field === 'lastName') lastNameErr.textContent = message;
        if (field === 'email') emailErr.textContent = message;
        if (field === 'phone') phoneErr.textContent = message;
    }

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        clearErrors();
        let isValid = true;

        const nameVal = firstName.value.trim();
        const lastVal = lastName.value.trim();
        const emailVal = email.value.trim();
        const phoneVal = phone.value.trim();

        if (!nameVal) {
            showFieldError('firstName', 'Укажите имя');
            isValid = false;
        }
        if (!lastVal) {
            showFieldError('lastName', 'Укажите фамилию');
            isValid = false;
        }
        if (!emailVal) {
            showFieldError('email', 'Введите email');
            isValid = false;
        } else if (!validateEmail(emailVal)) {
            showFieldError('email', 'Введите корректный email');
            isValid = false;
        }
        if (!phoneVal) {
            showFieldError('phone', 'Введите телефон');
            isValid = false;
        } else if (!validatePhone(phoneVal)) {
            showFieldError('phone', 'Введите номер (минимум 10 цифр)');
            isValid = false;
        }

        if (isValid) {
            modal.style.display = 'flex';
        }
    });

    function closeModal() {
        modal.style.display = 'none';
    }
    closeModalBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });

    // Плавный скролл к форме
    const bookingLinks = document.querySelectorAll('.booking-link, .btn-primary, #atmosphereLink');
    bookingLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const target = document.getElementById('booking-form');
            if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });

    const menuLink = document.getElementById('menuLink');
    if (menuLink) {
        menuLink.addEventListener('click', (e) => {
            e.preventDefault();
            alert('Меню скоро появится! Следите за обновлениями.');
        });
    }
})();