/**
 * Edge Cleaning Solutions - Main JavaScript
 * Handles smooth scrolling, form interactions, analytics, and page functionality
 */

// Cookie Consent Management
const CookieConsent = {
    getCookie: function(name) {
        const value = `; ${document.cookie}`;
        const parts = value.split(`; ${name}=`);
        if (parts.length === 2) return parts.pop().split(';').shift();
        return null;
    },

    setCookie: function(name, value, days) {
        const expires = new Date();
        expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000);
        document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/;SameSite=Lax`;
    },

    hasConsent: function() {
        return this.getCookie('cookieConsent') === 'accepted';
    },

    acceptCookies: function() {
        this.setCookie('cookieConsent', 'accepted', 365);
        this.hideBanner();
        this.initializeAnalytics();
    },

    declineCookies: function() {
        this.setCookie('cookieConsent', 'declined', 365);
        this.hideBanner();
    },

    showBanner: function() {
        const banner = document.getElementById('cookie-consent-banner');
        if (banner) {
            banner.style.display = 'block';
        }
    },

    hideBanner: function() {
        const banner = document.getElementById('cookie-consent-banner');
        if (banner) {
            banner.style.display = 'none';
        }
    },

    initializeAnalytics: function() {
        // Initialize Google Analytics if consent given
        if (typeof gtag !== 'undefined' && this.hasConsent()) {
            gtag('consent', 'update', {
                'analytics_storage': 'granted'
            });
        }
    },

    checkConsent: function() {
        const consent = this.getCookie('cookieConsent');
        if (!consent) {
            this.showBanner();
        } else if (consent === 'accepted') {
            this.initializeAnalytics();
        }
    }
};

// Smooth scroll to top function
function scrollToTop(event) {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
}

// Request service function - pre-fills the contact form
function requestService(serviceType) {
    const contactForm = document.getElementById('contact-form');
    const subjectDropdown = document.getElementById('subject');
    
    if (subjectDropdown && contactForm) {
        subjectDropdown.value = serviceType;
        contactForm.scrollIntoView({ behavior: 'smooth' });
    }
}

// Initialize smooth scrolling for navigation links
document.addEventListener('DOMContentLoaded', function() {
    // Check cookie consent status
    CookieConsent.checkConsent();

    // Set up cookie consent buttons
    const acceptBtn = document.getElementById('cookie-accept');
    const declineBtn = document.getElementById('cookie-decline');
    
    if (acceptBtn) {
        acceptBtn.addEventListener('click', function() {
            CookieConsent.acceptCookies();
        });
    }
    
    if (declineBtn) {
        declineBtn.addEventListener('click', function() {
            CookieConsent.declineCookies();
        });
    }

    // Smooth scroll for nav links
    document.querySelectorAll('a.nav-link').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const href = this.getAttribute('href');
            
            // Only handle hash links on the same page
            if (href && href.startsWith('#')) {
                const targetId = href.substring(1);
                const targetElement = document.getElementById(targetId);
                
                if (targetElement) {
                    e.preventDefault();
                    targetElement.scrollIntoView({ behavior: 'smooth' });
                }
            }
        });
    });

    // Form submission handling and tracking
    const contactForm = document.getElementById('contact-form');
    if (contactForm) {
        const submitButton = document.getElementById('hold-submit');
        const contactError = document.getElementById('contact-error');
        const pageLoadedAt = Date.now();
        let holdTimer = null;
        let holdConfirmed = false;

        submitButton.type = 'button';
        document.getElementById('submit-label').textContent = 'Hold to send';
        document.getElementById('hold-hint').hidden = false;

        function cancelHold() {
            clearTimeout(holdTimer);
            holdTimer = null;
            submitButton.classList.remove('holding');
        }

        function startHold() {
            if (holdTimer || submitButton.disabled) return;
            submitButton.classList.add('holding');
            holdTimer = setTimeout(function() {
                cancelHold();
                holdConfirmed = true;
                contactForm.requestSubmit();
                holdConfirmed = false;
            }, 1500);
        }

        submitButton.addEventListener('pointerdown', function(event) {
            if (event.button === 0) startHold();
        });
        ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(function(type) {
            submitButton.addEventListener(type, cancelHold);
        });
        submitButton.addEventListener('keydown', function(event) {
            if (event.key === ' ' || event.key === 'Enter') {
                event.preventDefault();
                if (!event.repeat) startHold();
            }
        });
        submitButton.addEventListener('keyup', cancelHold);
        submitButton.addEventListener('contextmenu', function(event) { event.preventDefault(); });

        contactForm.addEventListener('submit', async function(event) {
            event.preventDefault();
            contactError.hidden = true;

            if (!holdConfirmed) {
                contactError.textContent = 'Please press and hold the send button to submit your message.';
                contactError.hidden = false;
                return;
            }

            const phone = contactForm.elements.phone.value.trim();
            const phonePattern = /^[+()\d][\d\s().+-]{6,19}$/;
            if (contactForm.elements._gotcha.value !== '' ||
                Date.now() - pageLoadedAt < 3000 || !phonePattern.test(phone)) {
                contactError.textContent = 'Please check your phone number and try again in a moment.';
                contactError.hidden = false;
                return;
            }

            submitButton.disabled = true;
            let response;
            try {
                response = await fetch(contactForm.action, {
                    method: 'POST',
                    body: new FormData(contactForm),
                    headers: { Accept: 'application/json' }
                });
            } catch (error) {
                contactError.textContent = 'We could not confirm whether your message was sent. Please check before trying again.';
                contactError.hidden = false;
                submitButton.disabled = false;
                return;
            }

            if (!response.ok) {
                contactError.textContent = 'Your message could not be sent. Please try again later.';
                contactError.hidden = false;
                submitButton.disabled = false;
                return;
            }

            if (typeof gtag !== 'undefined' && CookieConsent.hasConsent()) {
                gtag('event', 'form_submission', {
                    'event_category': 'Contact',
                    'event_label': contactForm.elements.subject.value,
                    'form_id': 'contact-form'
                });
            }
            window.location.assign('thank-you.html');
        });
    }

    // Track "Request Service" button clicks
    document.querySelectorAll('button[onclick*="requestService"]').forEach(button => {
        button.addEventListener('click', function() {
            if (typeof gtag !== 'undefined' && CookieConsent.hasConsent()) {
                const serviceType = this.textContent || 'Unknown Service';
                gtag('event', 'request_service_click', {
                    'event_category': 'Engagement',
                    'event_label': serviceType
                });
            }
        });
    });

    // Add current year to footer if exists
    const yearElement = document.getElementById('current-year');
    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }
    
    // Modern Navigation Scroll Effect
    const navbar = document.querySelector('.modern-nav');
    if (navbar) {
        window.addEventListener('scroll', function() {
            if (window.scrollY > 50) {
                navbar.classList.add('scrolled');
            } else {
                navbar.classList.remove('scrolled');
            }
        });
    }
    
    // Scroll animations for sections (Intersection Observer)
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, observerOptions);
    
    // Observe service cards and testimonials
    document.querySelectorAll('.service-card-modern, .testimonial-card-modern, .feature-item').forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(30px)';
        el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(el);
    });
});
