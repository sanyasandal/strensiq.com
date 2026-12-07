function calcSidenavHeight() {
    const mobileHeaderHeight = document.querySelector("header.mobile-header").offsetHeight;
    const sidenav = document.querySelector(".mobile-header__sidenav.mobile-header__sidenav--opened");

    sidenav.style.height = `calc(100vh - ${mobileHeaderHeight}px)`;
}

// TODO toggle mobile side nav
$(".navbar-toggle").click(function () {
    $("body").toggleClass("activemenu");
    $("#navbar-collapse").toggleClass("add");
});

$(".mobile-header__toggle").click(function () {
    $("body").toggleClass("noscroll");
    $(".mobile-header").toggleClass("mobile-header--menu-opened");
    $(".mobile-header__container").toggleClass("mobile-header__container--menu-opened ");
    $(".mobile-header__toggle").toggleClass("mobile-header__toggle--opened");
    $(".mobile-header__sidenav ").toggleClass("mobile-header__sidenav--opened");

    calcSidenavHeight()
});

$("a.icon-close[data-cookie=close]").click(function () {
    setTimeout(() => {
        calcSidenavHeight()
    }, 0)
});

$(window).scroll(function () {
    $(".mobile-header").removeClass("mobile-header--menu-opened");
    $(".mobile-header__container").removeClass("mobile-header__container--menu-opened ");
    $(".mobile-header__toggle").removeClass("mobile-header__toggle--opened");
    $(".mobile-header__sidenav ").removeClass("mobile-header__sidenav--opened");
});


let lastScroll = $(window).scrollTop()

const observerOptions = {
    root: null,
    rootMargin: '10px',
    threshold: 0
}

let header
let floatingSubnav
let stickySubnavPoint

let showStikySubnav = false;

$(window).scroll(function () {
    const isMobile = window.matchMedia('(max-width: 1023px)').matches

    if (isMobile) {
        header = document.querySelector("header.mobile-header")
        floatingSubnav = document.querySelector("section.floating-subnav")
    }

    const currentScroll = $(window).scrollTop();

    if (isMobile) {
        if (!showStikySubnav) {
            floatingSubnav !== null && floatingSubnav.classList.remove("floating-subnav--opened")
        }
        if (currentScroll > lastScroll && (window.scrollY > 150)) {
            header.classList.remove("mobile-header--visible")
            header.classList.add("mobile-header--hidden")
            showStikySubnav && floatingSubnav !== null && floatingSubnav.classList.add("floating-subnav--opened")
        } else if (currentScroll < lastScroll && currentScroll > 0) {
            header.classList.add("mobile-header--visible")
            header.classList.remove("mobile-header--hidden")
            floatingSubnav !== null && floatingSubnav.classList.remove("floating-subnav--opened")
        } else {
            header.classList.remove("mobile-header--visible")
            header.classList.remove("mobile-header--hidden")
            floatingSubnav !== null && floatingSubnav.classList.remove("floating-subnav--opened")
        }

        $(".floating-subnav__menu").removeClass("floating-subnav__menu--opened");
        $(".dropdown-button").removeClass("dropdown-button--opened");

    }

    lastScroll = currentScroll <= 0 ? 0 : currentScroll;
});

const pageSubnav = document.querySelector(".subnav-intersected");
const pageSubnavObserver = new IntersectionObserver(function (entries, observer) {
    entries.forEach(entry => {
        if (!entry.isIntersecting && entry.boundingClientRect.top < 0) {
            showStikySubnav = true
        } else {
            showStikySubnav = false
        }
    })
}, observerOptions)

// if pageSubnav exists
if (pageSubnav) {
    pageSubnavObserver.observe(pageSubnav);
}

const ISISection = document.querySelector(".isi-inPageHeader.isi-header");
const ISIObserver = new IntersectionObserver(function (entries, observer) {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            showStikySubnav = true
        } else {

            if (entry.boundingClientRect.top < 0) {
                showStikySubnav = false
            }
        }
    })
}, { ...observerOptions, rootMargin: '0px', threshold: 1 })

if (ISISection) {
    ISIObserver.observe(ISISection);
}


$('document').ready(function () {
    // add Active Class to sub menu items and parent li 
    let navItems = document.querySelectorAll('.sidenav__menu-item a');
    let mainNavItems = document.querySelectorAll('.sidenav__menu > a');
    navItems.forEach(navItem => {
        if (navItem.href === location.href) {
            $(navItem).addClass("menu-item--active")
        }
    });
});

// Floating subnav behavior ====================================

/** Toggle button click */
$(".floating-subnav .dropdown-button").click(function () {
    $(".floating-subnav__menu").toggleClass("floating-subnav__menu--opened");
    $(".dropdown-button").toggleClass("dropdown-button--opened");
});
// Floating subnav behavior ====================================

// Find if hero-box exists, if exists, set floating menu height to the same as the hero-box

// run screip only only for tablet or bigger screens

// Only on 768px and bigger screens

$(document).ready(function () {


    function resizeFloatingMenu() {
        if ($('.hero-box').length) {
            let heroHeight = $('.hero-box').outerHeight();
            setTimeout(function () {
                $('.hpp-dtc-m-sidebar').css('height', heroHeight);
            }, 1000)
        }
    }

    resizeFloatingMenu();
    // run only on tablet or bigger screens
    let mql = window.matchMedia('(min-width: 768px)');
    if (mql.matches) {
        resizeFloatingMenu();
        // call function on window reize
        window.addEventListener('resize', resizeFloatingMenu);
    }
})


var selectedStep1;
var step2OptionsSelected = [];
function stepOneCard(cardType) {
    const cards = document.querySelector('#quiz').children;
    selectedStep1 = cardType;
    console.log('Step? :', cardType);
    switch (cardType) {
        case 'question': {
            cards[0].classList.add('selected');
            cards[1].classList.remove('selected');
            cards[2].classList.remove('selected');
            break;
        }
        case 'magnify': {
            cards[0].classList.remove('selected');
            cards[1].classList.add('selected');
            cards[2].classList.remove('selected');
            break;
        }
        case 'medical': {
            cards[0].classList.remove('selected');
            cards[1].classList.remove('selected');
            cards[2].classList.add('selected');
            break;
        }
    }
    document.querySelector('button.hpp-dtc-lets-connect_button.next').disabled = false;
}
function nextBtn() {
    if (document.querySelector('button.hpp-dtc-lets-connect_button.next p').innerHTML === 'NEXT') {
        step2OptionsSelected = [];
        const cards = document.querySelector('#quiz').children;
        for (let i = 0; i < cards.length; i++) {
            cards[i].style.display = 'none';
        }
        switch (selectedStep1) {
            case 'question': {
                document.querySelector('#questions').style.display = 'flex';
                document.querySelector('#magnify').style.display = 'none';
                document.querySelector('#medical').style.display = 'none';
                break;
            }
            case 'magnify': {
                document.querySelector('#questions').style.display = 'none';
                document.querySelector('#magnify').style.display = 'flex';
                document.querySelector('#medical').style.display = 'none';
                break;
            }
            case 'medical': {
                document.querySelector('#questions').style.display = 'none';
                document.querySelector('#magnify').style.display = 'none';
                document.querySelector('#medical').style.display = 'flex';
                break;
            }
        }
        document.querySelector('button.hpp-dtc-lets-connect_button.prev').classList.remove('invisible');
        document.querySelector('button.hpp-dtc-lets-connect_button.next p').innerHTML = 'RESULTS';
        document.querySelector('button.hpp-dtc-lets-connect_button.next').disabled = true;
        document.querySelectorAll('.hpp-dtc-lets-connect_pagination span')[1].classList.add('dot-selected');
        document.querySelectorAll('.hpp-dtc-lets-connect_pagination span')[0].classList.remove('dot-selected');
        document.querySelector('.hpp-dtc-lets-connect .main-title').innerHTML = 'I WOULD LIKE TO...';
        document.querySelector('.hpp-dtc-lets-connect .secondary-title').classList.remove('invisible');
    } else {
        document.querySelector('button.hpp-dtc-lets-connect_button.next').classList.add('invisible');
        document.querySelector('button.hpp-dtc-lets-connect_button.prev').classList.add('invisible');
        document.querySelector('.hpp-dtc-lets-connect_pagination').style.display = 'none';
        document.querySelector('#questions').style.display = 'none';
        document.querySelector('#magnify').style.display = 'none';
        document.querySelector('#medical').style.display = 'none';
        document.querySelector('.hpp-dtc-lets-connect_form').style.display = 'flex';
        document.getElementById('question3').classList.add('d-none');

        document.querySelector('.hpp-dtc-lets-connect_form .sign-up').style.display = 'none';
        document.querySelector('.hpp-dtc-lets-connect_form .attend-hpp').style.display = 'none';
        document.querySelector('.hpp-dtc-lets-connect_form .connect-with-onesource').style.display = 'none';
        document.querySelector('.hpp-dtc-lets-connect_form .request-starter-kit').style.display = 'none';
        document.querySelector('.hpp-dtc-lets-connect_form hr').style.display = 'none';

        document.getElementById('question3').classList.remove('d-none');
        switch (selectedStep1) {
            case 'question': {
                if (step2OptionsSelected.length === 1 && step2OptionsSelected.includes(0)) {

                    document.querySelector('.hpp-dtc-lets-connect_form .sign-up').style.display = 'block';
                    document.querySelector('#question3 img').setAttribute('src', '/-/media/strensiq_com_redesign/global/becky.png');
                    document.querySelector('#question3 p').innerHTML = "Hypophosphatasia (HPP) is often misdiagnosed as other conditions. But the more physicians out there, the more parents out there that are aware of the symptoms, they can ask about it and potentially get a correct diagnosis quicker than they otherwise would.”";
                    document.querySelector('#question3 .autor').innerHTML = 'Becky, Caregiver HPP STAR';

                    // Form header info
                    document.querySelector('.hpp-dtc-lets-connect_form .intro_infoTitle').innerHTML = 'Want information about HPP?';
                    document.querySelector('.sign-up .intro_subtitle').innerHTML = 'SIGN UP FOR OUR PEER CONNECTS PROGRAM TO TALK TO SOMEONE WHO IS TREATING WITH STRENSIQ';
                    document.querySelector('.sign-up .intro_subtitleContent').innerHTML = 'Peer Connects is a phone-based program that matches you with an HPP STAR who will share their story with you and can answer questions about HPP.';
                    document.querySelector('.hpp-dtc-lets-connect_form .instructions').innerHTML = 'Fill out the form below to connect with an HPP STAR.';

                } else if (step2OptionsSelected.length === 1 && step2OptionsSelected.includes(1)) {
                    document.querySelector('.hpp-dtc-lets-connect_form .attend-hpp').style.display = 'block';
                    document.querySelector('#question3 img').setAttribute('src', '/-/media/strensiq_com_redesign/global/dave-sharon.png');
                    document.querySelector('#question3 p').innerHTML = "We believe that telling our story helps to facilitate hope in others.”";
                    document.querySelector('#question3 span').innerHTML = 'Dave, HPP STAR and Sharon, Caregiver HPP STAR';

                    // Form header info
                    document.querySelector('.hpp-dtc-lets-connect_form .intro_infoTitle').innerHTML = 'Want information about HPP?';
                    document.querySelector('.attend-hpp .intro_subtitle').innerHTML = 'Attend an HPP Educational Event';
                    document.querySelector('.attend-hpp .intro_subtitleContent').innerHTML = 'Register to attend an educational, no-cost HPP webinar and/or live event. You’ll hear from someone whose life has been impacted by HPP as well as a healthcare provider specializing in HPP.';
                    // document.querySelector('.hpp-dtc-lets-connect_form .instructions').innerHTML = 'Fill out the form below to connect with an HPP STAR.';
                    document.querySelector('.hpp-dtc-lets-connect_form .register-now').style.display = 'block';
                    document.querySelector('.hpp-dtc-lets-connect_form .content').style.display = 'none';
                } else {
                    document.querySelector('.hpp-dtc-lets-connect_form .sign-up').style.display = 'block';
                    document.querySelector('.hpp-dtc-lets-connect_form .attend-hpp').style.display = 'block';
                    document.querySelector('.hpp-dtc-lets-connect_form hr').style.display = 'block';
                    document.querySelector('#question3 img').setAttribute('src', '/-/media/strensiq_com_redesign/global/becky.png');
                    document.querySelector('#question3 p').innerHTML = "Hypophosphatasia (HPP) is often misdiagnosed as other conditions. But the more physicians out there, the more parents out there that are aware of the symptoms, they can ask about it and potentially get a correct diagnosis quicker than they otherwise would.”";
                    document.querySelector('#question3 .autor').innerHTML = 'Becky, Caregiver HPP STAR';

                    // Form header info
                    document.querySelector('.hpp-dtc-lets-connect_form .intro_infoTitle').innerHTML = 'Want information about HPP?';
                    document.querySelector('.sign-up .intro_subtitle').innerHTML = 'SIGN UP FOR OUR PEER CONNECTS PROGRAM TO TALK TO SOMEONE WHO IS TREATING WITH STRENSIQ';
                    document.querySelector('.sign-up .intro_subtitleContent').innerHTML = 'Peer Connects is a phone-based program that matches you with an HPP STAR who will share their story with you and can answer questions about HPP.';
                    document.querySelector('.hpp-dtc-lets-connect_form .instructions').innerHTML = 'Fill out the form below to connect with an HPP STAR.';

                    document.querySelector('.hpp-dtc-lets-connect_form .register-now').style.display = 'block';
                }
                break;
            }
            case 'magnify': {
                document.querySelector('.hpp-dtc-lets-connect_form .intro_infoTitle').innerHTML = 'Want information about starting treatment with strensiq?';

                if (step2OptionsSelected.includes(0)) {
                    document.querySelector('.hpp-dtc-lets-connect_form .sign-up').style.display = 'block';
                    document.querySelector('#question3 img').setAttribute('src', '/-/media/strensiq_com_redesign/global/sharon.png');
                    document.querySelector('#question3 p').innerHTML = "We all have our challenges, and HPP is mine. If I can help someone else because of my experiences, I am grateful.”";
                    document.querySelector('#question3 .autor').innerHTML = 'Sharon, HPP STAR';

                    // Form header info

                    document.querySelector('.sign-up .intro_subtitle').innerHTML = 'SIGN UP FOR OUR PEER CONNECTS PROGRAM TO TALK TO SOMEONE IMPACTED BY HPP';
                    document.querySelector('.sign-up .intro_subtitleContent').innerHTML = 'Peer Connects is a phone-based program that matches you with an HPP STAR who will share their story with you and can answer questions about HPP.';
                    document.querySelector('.hpp-dtc-lets-connect_form .instructions').innerHTML = 'Fill out the form below to connect with an HPP STAR.';
                }
                if (step2OptionsSelected.includes(1)) {
                    document.querySelector('.hpp-dtc-lets-connect_form .connect-with-onesource').style.display = 'block';
                    document.querySelector('#question3 img').setAttribute('src', '/-/media/strensiq_com_redesign/global/sharon.png');
                    document.querySelector('#question3 p').innerHTML = "In connecting with OneSource™, I got such great information. They helped me with my insurance, they helped me with my questions. If they didn’t have the answers, they helped me find them. There’s always wonderful people on the other end of the line that make me feel as though I’m not alone in this.”";
                    document.querySelector('#question3 span').innerHTML = 'Sharon, HPP STAR';

                    // Form header info
                    document.querySelector('.hpp-dtc-lets-connect_form .intro_infoTitle').innerHTML = 'Want information about starting treatment with strensiq?';
                    document.querySelector('.connect-with-onesource .intro_subtitle').innerHTML = 'Connect with OneSource™';
                    document.querySelector('.connect-with-onesource .intro_subtitleContent').innerHTML = 'OneSource™ is a complimentary, personalized patient support program offered by Alexion. When you enroll in the program, you’ll work with a dedicated team of people with expertise in rare conditions and health insurance.';
                    document.querySelector('.hpp-dtc-lets-connect_form .instructions').innerHTML = 'Fill out the form below to get in touch with a OneSource™ team member.';
                }
                if (step2OptionsSelected.includes(2)) {
                    document.querySelector('.hpp-dtc-lets-connect_form .attend-hpp').style.display = 'block';
                    document.querySelector('#question3 img').setAttribute('src', '/-/media/strensiq_com_redesign/global/dave-sharon.png');
                    document.querySelector('#question3 p').innerHTML = "We believe that telling our story helps to facilitate hope in others.”";
                    document.querySelector('#question3 span').innerHTML = 'Dave, HPP STAR and Sharon, Caregiver HPP STAR';

                    // Form header info
                    document.querySelector('.hpp-dtc-lets-connect_form .intro_infoTitle').innerHTML = 'Want information about starting treatment with strensiq?';
                    document.querySelector('.attend-hpp .intro_subtitle').innerHTML = 'Attend an HPP Educational Event';
                    document.querySelector('.attend-hpp .intro_subtitleContent').innerHTML = 'Register to attend an educational, no-cost HPP webinar and/or live event. You’ll hear from someone whose life has been impacted by HPP as well as a healthcare provider specializing in HPP.';
                    document.querySelector('.hpp-dtc-lets-connect_form .register-now').style.display = 'block';
                    document.querySelector('.hpp-dtc-lets-connect_form .content').style.display = 'none';
                }
                if (step2OptionsSelected.includes(3)) {
                    document.querySelector('.hpp-dtc-lets-connect_form .request-starter-kit').style.display = 'block';
                    document.querySelector('#question3 img').setAttribute('src', '/-/media/strensiq_com_redesign/global/becky-juliana.png');
                    document.querySelector('#question3 p').innerHTML = "When we decided that Juliana was going to take STRENSIQ, and that we had to deliver it by injection, I think I was more nervous than Juliana was. We were trained at the doctor’s office, and I administered that first injection and Juliana didn’t bat an eyelash.” ";
                    document.querySelector('#question3 .autor').innerHTML = 'Becky, Caregiver HPP STAR and Juliana, who lives with HPP';

                    // Form header info
                    document.querySelector('.hpp-dtc-lets-connect_form .intro_infoTitle').innerHTML = 'Want information about starting treatment with strensiq?';
                    document.querySelector('.request-starter-kit .intro_subtitle').innerHTML = 'REQUEST A STARTER KIT';
                    document.querySelector('.request-starter-kit .intro_subtitleContent').innerHTML = 'Coping with HPP can be difficult but administering treatment shouldn’t have to be. The STRENSIQ Patient Starter Kit is equipped with tools to help familiarize you with STRENSIQ.';
                    document.querySelector('.hpp-dtc-lets-connect_form .instructions').innerHTML = 'Fill out the form below to request a STRENSIQ Patient Starter Kit if you have not already received one.';
                }

                if (step2OptionsSelected.length > 1) {
                    document.querySelector('#question3 img').setAttribute('src', '/-/media/strensiq_com_redesign/global/sharon.png');
                    document.querySelector('#question3 p').innerHTML = "We all have our challenges, and HPP is mine. If I can help someone else because of my experiences, I am grateful.”";
                    document.querySelector('#question3 .autor').innerHTML = 'Sharon, HPP STAR';
                    document.querySelector('.hpp-dtc-lets-connect_form .content').style.display = 'block';
                    document.querySelector('.hpp-dtc-lets-connect_form .instructions').innerHTML = 'Fill out the form below to connect with an HPP STAR and get in touch with a OneSource™ team member.';
                }

                if (step2OptionsSelected.includes(0) && step2OptionsSelected.includes(1)) {
                    document.querySelectorAll('.hpp-dtc-lets-connect_form hr')[1].style.display = 'block';
                }
                if (step2OptionsSelected.includes(1) && step2OptionsSelected.includes(2)) {
                    document.querySelectorAll('.hpp-dtc-lets-connect_form hr')[0].style.display = 'block';
                }
                if (step2OptionsSelected.includes(2) && step2OptionsSelected.includes(3)) {
                    document.querySelectorAll('.hpp-dtc-lets-connect_form hr')[2].style.display = 'block';
                }
                break;
            }
            case 'medical': {
                // Form header info
                document.querySelector('.hpp-dtc-lets-connect_form .intro_infoTitle').innerHTML = 'WANT SUPPORT AND INFORMATION FOR HPP AND STRENSIQ?';
                if (step2OptionsSelected.includes(0)) {

                    document.querySelector('.hpp-dtc-lets-connect_form .sign-up').style.display = 'block';
                    document.querySelector('#question3 img').setAttribute('src', '/-/media/strensiq_com_redesign/global/becky.png');
                    document.querySelector('#question3 p').innerHTML = "I think the Peer Connects program is a nice way to communicate with patients on a one-on-one basis, hear their story, share our story, and really just help people through their diagnosis.”";
                    document.querySelector('#question3 .autor').innerHTML = 'Becky, Caregiver HPP STAR';

                    document.querySelector('.sign-up .intro_subtitle').innerHTML = 'SIGN UP FOR OUR PEER CONNECTS PROGRAM TO TALK TO SOMEONE WHO IS TREATING WITH STRENSIQ';
                    document.querySelector('.sign-up .intro_subtitleContent').innerHTML = 'Peer Connects is a phone-based program that matches you with an HPP STAR who will share their story with you and can answer questions about HPP.';
                    document.querySelector('.hpp-dtc-lets-connect_form .instructions').innerHTML = 'Fill out the form below to connect with an HPP STAR.';

                }
                if (step2OptionsSelected.includes(1)) {
                    document.querySelector('.hpp-dtc-lets-connect_form .attend-hpp').style.display = 'block';
                    document.querySelector('#question3 img').setAttribute('src', '/-/media/strensiq_com_redesign/global/sharon.png');
                    document.querySelector('#question3 p').innerHTML = "It’s just so important to have human connection. You can learn about the disease, you can read about it on the internet, but to actually talk to people who are educated about it and can guide you and comfort you is really so important.”";
                    document.querySelector('#question3 span').innerHTML = 'Sharon, HPP STAR';

                    document.querySelector('.attend-hpp .intro_subtitle').innerHTML = 'ATTEND AN HPP EDUCATIONAL EVENT';
                    document.querySelector('.attend-hpp .intro_subtitleContent').innerHTML = 'Register to attend an educational, no-cost HPP webinar and/or live event. You’ll hear from someone whose life has been impacted by HPP as well as a healthcare provider specializing in HPP.';
                    document.querySelector('.hpp-dtc-lets-connect_form .register-now').style.display = 'block';
                    document.querySelector('.hpp-dtc-lets-connect_form .content').style.display = 'none';
                }
                if (step2OptionsSelected.includes(2)) {
                    document.querySelector('.hpp-dtc-lets-connect_form .connect-with-onesource').style.display = 'block';
                    document.querySelector('#question3 img').setAttribute('src', '/-/media/strensiq_com_redesign/pages/resources/resource.png');
                    document.querySelector('#question3 p').innerHTML = "The case manager was great and asked a lot of great questions. It really gave me that opportunity to talk to somebody who knew what hypophosphatasia was.”";
                    document.querySelector('#question3 .autor').innerHTML = 'Ray, HPP STAR';

                    document.querySelector('.connect-with-onesource .intro_subtitle').innerHTML = 'CONNECT WITH ONESOURCE&trade;';
                    document.querySelector('.connect-with-onesource .intro_subtitleContent').innerHTML = 'OneSource™ is a complimentary, personalized patient support program offered by Alexion. When you enroll in the program, you’ll work with a dedicated team of people with expertise in rare conditions and health insurance.';
                    document.querySelector('.hpp-dtc-lets-connect_form .instructions').innerHTML = 'Fill out the form below to get in touch with a OneSource&trade; team member.	';
                }
                if (step2OptionsSelected.includes(3)) {
                    document.querySelector('.hpp-dtc-lets-connect_form .request-starter-kit').style.display = 'block';
                    document.querySelector('#question3 img').setAttribute('src', '/-/media/strensiq_com_redesign/global/becky-juliana.png');
                    document.querySelector('#question3 p').innerHTML = "When we decided that Juliana was going to take STRENSIQ, and that we had to deliver it by injection, I think I was more nervous than Juliana was. We were trained at the doctor’s office, and I administered that first injection and Juliana didn’t bat an eyelash.”";
                    document.querySelector('#question3 .autor').innerHTML = 'Becky, Caregiver HPP STAR and Juliana, who lives with HPP';

                    document.querySelector('.request-starter-kit .intro_subtitle').innerHTML = 'REQUEST A STARTER KIT';
                    document.querySelector('.request-starter-kit .intro_subtitleContent').innerHTML = 'Coping with HPP can be difficult but administering treatment shouldn’t have to be. The STRENSIQ Patient Starter Kit is equipped with tools to help familiarize you with STRENSIQ.';
                    document.querySelector('.hpp-dtc-lets-connect_form .instructions').innerHTML = 'Fill out the form below to request a STRENSIQ Patient Starter Kit if you have not already received one.';
                }
                if (step2OptionsSelected.length > 1) {
                    document.querySelector('#question3 img').setAttribute('src', '/-/media/strensiq_com_redesign/global/becky.png');
                    document.querySelector('#question3 p').innerHTML = "I think the Peer Connects program is a nice way to communicate with patients on a one-on-one basis, hear their story, share our story, and really just help people through their diagnosis.”";
                    document.querySelector('#question3 .autor').innerHTML = 'Becky, Caregiver HPP STAR';
                    document.querySelector('.hpp-dtc-lets-connect_form .content').style.display = 'block';
                    document.querySelector('.hpp-dtc-lets-connect_form .instructions').innerHTML = 'Fill out the form below to connect with an HPP STAR.';
                }
                if (step2OptionsSelected.includes(0) && step2OptionsSelected.includes(1)) {
                    document.querySelectorAll('.hpp-dtc-lets-connect_form hr')[0].style.display = 'block';
                }
                if (step2OptionsSelected.includes(1) && step2OptionsSelected.includes(2)) {
                    document.querySelectorAll('.hpp-dtc-lets-connect_form hr')[1].style.display = 'block';
                }
                if (step2OptionsSelected.includes(2) && step2OptionsSelected.includes(3)) {
                    document.querySelectorAll('.hpp-dtc-lets-connect_form hr')[2].style.display = 'block';
                }
                break;
            }
        }
        document.querySelector('.hpp-dtc-lets-connect .hpp-dtc-lets-connect_title').style.display = 'none';
        document.querySelector('.hpp-dtc-lets-connect .hpp-dtc-lets-connect_cards').style.display = 'none';
        document.querySelector('.hpp-dtc-lets-connect .secondary-title').classList.add('invisible');
        document.querySelector('.hpp-dtc-lets-connect .main-title').style.display = 'none';
        document.querySelector('.hpp-dtc-lets-connect .lets-connect').style.display = 'none';
        document.querySelector('.hpp-dtc-lets-connect_form').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}
function prevBtn() {
    const cards = document.querySelector('#quiz').children;
    for (let i = 0; i < cards.length; i++) {
        cards[i].style.display = 'flex';
    }
    document.querySelector('button.hpp-dtc-lets-connect_button.prev').classList.add('invisible');
    document.querySelector('button.hpp-dtc-lets-connect_button.next p').innerHTML = 'NEXT';
    document.querySelectorAll('.hpp-dtc-lets-connect_pagination span')[0].classList.add('dot-selected');
    document.querySelectorAll('.hpp-dtc-lets-connect_pagination span')[1].classList.remove('dot-selected');
    document.querySelector('#questions').style.display = 'none';
    document.querySelector('#magnify').style.display = 'none';
    document.querySelector('#medical').style.display = 'none';
    document.querySelector('.hpp-dtc-lets-connect .main-title').innerHTML = 'WHICH BEST DESCRIBES YOU?';
    document.querySelector('.hpp-dtc-lets-connect .secondary-title').classList.add('invisible');
    let title = document.querySelector('.hpp-dtc-lets-connect .secondary-title');
    console.log('Title: ', title)
    stepOneCard(selectedStep1);
}

function step2Card(parentIndex, childIndex) {
    const cards = document.querySelectorAll('.hpp-dtc-lets-connect_cards');
    if (cards[parentIndex].children[childIndex].classList.contains('active')) {
        cards[parentIndex].children[childIndex].classList.remove('active');
    } else {
        cards[parentIndex].children[childIndex].classList.add('active');
    }
    let counter = 0;
    step2OptionsSelected = [];
    for (let i = 0; i < cards[parentIndex].children.length; i++) {
        if (cards[parentIndex].children[i].classList.contains('active')) {
            step2OptionsSelected.push(i);
            counter++;
        }
    }
    if (counter > 0) {
        document.querySelector('button.hpp-dtc-lets-connect_button.next').disabled = false;
    } else {
        document.querySelector('button.hpp-dtc-lets-connect_button.next').disabled = true;
    }
}
let invalidCounter = 0;
function letsConnectFormSubmit() {
    event.preventDefault();
    formValidations();
    if (invalidCounter === 0) {
        document.querySelector('.hpp-dtc-lets-connect_form .form').style.display = 'none';
        document.querySelector('.hpp-dtc-lets-connect_form .thank-you').style.display = 'block';
        switch (selectedStep1) {
            case 'question': {
                if (step2OptionsSelected.length === 1) {
                    document.querySelector('.thank-you h2').innerHTML = 'THANK YOU';
                    document.querySelector('.thank-you p').innerHTML = 'Your request has been submitted and you will be hearing from an HPP STAR shortly.';
                } else {
                    document.querySelector('.thank-you h2').innerHTML = 'THANK YOU';
                    document.querySelector('.thank-you p').innerHTML = 'Your request has been submitted and you will be hearing from an HPP STAR and a OneSource™ team member shortly.';
                }
                break;
            }
            case 'magnify': {
                if (step2OptionsSelected.length === 1) {
                    document.querySelector('.thank-you h2').innerHTML = 'THANK YOU';
                    document.querySelector('.thank-you p').innerHTML = 'Your request has been submitted and you will be hearing from an HPP STAR shortly.';
                } else {
                    document.querySelector('.thank-you h2').innerHTML = 'THANK YOU';
                    document.querySelector('.thank-you p').innerHTML = 'Your request has been submitted and you will be hearing from an HPP STAR and a OneSource™ team member shortly.';
                }
                break;
            }
            case 'medical': {
                if (step2OptionsSelected.length === 1) {
                    document.querySelector('.thank-you h2').innerHTML = 'THANK YOU';
                    document.querySelector('.thank-you p').innerHTML = 'Your request has been submitted and you will be hearing from an HPP STAR shortly.';
                } else {
                    document.querySelector('.thank-you h2').innerHTML = 'THANK YOU';
                    document.querySelector('.thank-you p').innerHTML = 'Your request has been submitted and you will be hearing from an HPP STAR and a OneSource™ team member shortly.';
                }
                break;
            }
        }
    }
}

function formValidations() {
    const fname = document.getElementById('fname');
    const lname = document.getElementById('lname');
    const email = document.getElementById('email');
    const zipcode = document.getElementById('zipcode');
    const opt18 = document.getElementById('18opt');
    const iam = document.getElementById('iam');
    invalidCounter = 0;
    if (fname.value == "") {
        fname.focus();
        invalidCounter++;
        document.querySelectorAll('#letsConnectForm .invalid-feedback')[0].style.display = 'block';
    } else {
        document.querySelectorAll('#letsConnectForm .invalid-feedback')[0].style.display = 'none';
    }
    if (lname.value == "") {
        lname.focus();
        invalidCounter++;
        document.querySelectorAll('#letsConnectForm .invalid-feedback')[1].style.display = 'block';
    } else {
        document.querySelectorAll('#letsConnectForm .invalid-feedback')[1].style.display = 'none';
    }
    const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/g;
    if (email.value == "" || !emailRegex.test(email.value)) {
        email.focus();
        invalidCounter++;
        document.querySelectorAll('#letsConnectForm .invalid-feedback')[2].style.display = 'block';
    } else {
        document.querySelectorAll('#letsConnectForm .invalid-feedback')[2].style.display = 'none';
    }
    if (zipcode.value == "" || !/[0-9]+/.test(Number(zipcode.value))) {
        zipcode.focus();
        document.querySelectorAll('#letsConnectForm .invalid-feedback')[3].style.display = 'block';
    } else {
        document.querySelectorAll('#letsConnectForm .invalid-feedback')[3].style.display = 'none';
    }
    if (iam.value === '') {
        invalidCounter++;
        iam.focus();
        document.querySelectorAll('#letsConnectForm .invalid-feedback')[4].style.display = 'block';
    } else {
        document.querySelectorAll('#letsConnectForm .invalid-feedback')[4].style.display = 'none';
    }
    if (!opt18.checked) {
        invalidCounter++;
        document.querySelector('#letsConnectForm .form-check_age').style.color = '#dc3545';
    } else {
        document.querySelector('#letsConnectForm .form-check_age').style.color = '#000';
    }
    return true;
}
$('document').ready(function () {
    // add Active Class to sub menu items and parent li 
    let navItems = document.querySelectorAll('.subnav  li a');
    let mainNavItems = document.querySelectorAll('.nav > li a');
    navItems.forEach(navItem => {
        if (navItem.href === location.href) {
            $(navItem).addClass("active")
            $(navItem).closest('.hasSubNav').addClass('activeli');
        }
    });
    var whatishppElement = $('.in-flex.nav li:nth-child(2)').find('a');

    if (whatishppElement && whatishppElement[0].href === location.href) {
        var activeClass = $('.in-flex.nav li:nth-child(2)')[0];
        $(activeClass).addClass('activeli');
        var isMobile = Math.min(window.screen.width, window.screen.height) < 768 || navigator.userAgent.indexOf("Mobi") > -1;
        if (isMobile) {
            $(activeClass).addClass('activelisg');
        }
    }

});

// Launch bootstrap modal on #cookie-link click
$('#cookie-link').click(function (e) {
    e.preventDefault();
    e.stopPropagation();
    $('#cookieModal').modal('show');
});

$(document).on('click', '#cookieModal .confirm-button', function (e) {
    e.preventDefault();
    const href = $(this).attr('href');
    window.open(href, '_blank');
    $('#cookieModal').modal('hide');
})

// Cookie Code
$(document).ready(function () {
    const cookieDisclaimer = document.cookie.split('; ').find(row => row.startsWith('cookieDisclaimer='));
    if (cookieDisclaimer) {
        $('.cookie-disclaimer').hide();
        $('[role="main"]').css('margin-top', '0');
    }
    else {
        $('.cookie-disclaimer').show();
        const barHeight = $('.cookie-disclaimer').outerHeight();
        $('[role="main"]').css('margin-top', barHeight);
        let mql = window.matchMedia('(max-width: 1023px)');
        if (mql.matches) {
            $('.navbar-toggle, .site-header .get-cta').toggleClass('no-cookie')
        }
        const barHeightDesktop = $('.site-header.header .cookie-disclaimer').outerHeight();
        let mqlDesktop = window.matchMedia('(min-width: 1024px)');
        if (mqlDesktop.matches) {
            $('.hpp-dtc-m-hero:first-of-type').css('margin-top', barHeightDesktop);
        }
    }
});
// on data-cookie click
$(document).on('click', '[data-cookie]', function (e) {
    e.preventDefault();
    const cookieName = 'cookieDisclaimer';
    const cookieValue = 'true';
    document.cookie = `${cookieName}=${cookieValue}; path=/`;
    $('.cookie-disclaimer').hide();
    $('[role="main"]').css('margin-top', '0');
    $('.navbar-toggle, .site-header .get-cta').removeClass('no-cookie')
})

// Modal Functionality only all links with target="_blank" are affected
/* The above code is adding an event listener to all links that have a target of
_blank. When the link is clicked, the event is stopped and the modal is shown.
When the modal is shown, the confirm button is added an event listener that
opens the link in a new tab. */
let redirection = {};
  const confirmButton = document.querySelector('#cookieModal .confirm-button');
    
    /* Adding an event listener to the confirm button. When the button is clicked, the
    event is prevented from propagating and the default action is prevented. Then
    the window is opened with the href and target attributes. Finally, the modal is
    hidden. */
    confirmButton.addEventListener('click', (buttonEvent) => {
        buttonEvent.preventDefault();
        buttonEvent.stopPropagation();
        window.open(redirection.href, redirection.target);
		
        $('#cookieModal').modal('hide');
		
    });
$('a[href*="https://"]:not([href$=".pdf"]').click(function (e) {
   
    /**
     * It returns an object with the href and target of the first link it finds in the
     * DOM tree.
     * @param element {HTMLElement} - The element that was clicked.
     * @returns {{href: string, target: string}} an object with two properties: href and target.
     */
	 if(!($(this).attr('class'))?.includes('ignore-popup'))
	 {
    const getRedirectInfo = function(element) {
        const href = element.href;
        const target = element.target || '_self';
        if (href) {
            return {href, target}
        } else {
            return getRedirectInfo(element.parentElement)
        }
    }

    redirection = getRedirectInfo(e.target);

    e.preventDefault();
    e.stopPropagation();
         if (($(this).attr('class'))?.includes('external-social-link')) {
             $('.internal-modal-content').hide();
             $('.external-modal-content').show();

         }
