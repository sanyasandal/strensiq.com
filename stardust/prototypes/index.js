/*
 * strensiq.com replica — Let's Connect quiz. The source state machine (scripts/main.js: stepOneCard / nextBtn /
 * prevBtn / step2Card) ported with its strings verbatim — the recommendation copy lives in this JS on the live
 * site. Changes: console.log removed, image paths rehosted, inline onclick → data-* wiring below, and the
 * Sitecore form submission is BLOCKED (regulated PII; stardust/first-page/dynamic-features.md row 3).
 */
(() => {
var selectedStep1;
var step2OptionsSelected = [];
function stepOneCard(cardType) {
    const cards = document.querySelector('#quiz').children;
    selectedStep1 = cardType;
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
                    document.querySelector('#question3 img').setAttribute('src', 'assets/media/becky.png');
                    document.querySelector('#question3 p').innerHTML = "Hypophosphatasia (HPP) is often misdiagnosed as other conditions. But the more physicians out there, the more parents out there that are aware of the symptoms, they can ask about it and potentially get a correct diagnosis quicker than they otherwise would.”";
                    document.querySelector('#question3 .autor').innerHTML = 'Becky, Caregiver HPP STAR';

                    // Form header info
                    document.querySelector('.hpp-dtc-lets-connect_form .intro_infoTitle').innerHTML = 'Want information about HPP?';
                    document.querySelector('.sign-up .intro_subtitle').innerHTML = 'SIGN UP FOR OUR PEER CONNECTS PROGRAM TO TALK TO SOMEONE WHO IS TREATING WITH STRENSIQ';
                    document.querySelector('.sign-up .intro_subtitleContent').innerHTML = 'Peer Connects is a phone-based program that matches you with an HPP STAR who will share their story with you and can answer questions about HPP.';
                    document.querySelector('.hpp-dtc-lets-connect_form .instructions').innerHTML = 'Fill out the form below to connect with an HPP STAR.';

                } else if (step2OptionsSelected.length === 1 && step2OptionsSelected.includes(1)) {
                    document.querySelector('.hpp-dtc-lets-connect_form .attend-hpp').style.display = 'block';
                    document.querySelector('#question3 img').setAttribute('src', 'assets/media/dave-sharon.png');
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
                    document.querySelector('#question3 img').setAttribute('src', 'assets/media/becky.png');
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
                    document.querySelector('#question3 img').setAttribute('src', 'assets/media/sharon.png');
                    document.querySelector('#question3 p').innerHTML = "We all have our challenges, and HPP is mine. If I can help someone else because of my experiences, I am grateful.”";
                    document.querySelector('#question3 .autor').innerHTML = 'Sharon, HPP STAR';

                    // Form header info

                    document.querySelector('.sign-up .intro_subtitle').innerHTML = 'SIGN UP FOR OUR PEER CONNECTS PROGRAM TO TALK TO SOMEONE IMPACTED BY HPP';
                    document.querySelector('.sign-up .intro_subtitleContent').innerHTML = 'Peer Connects is a phone-based program that matches you with an HPP STAR who will share their story with you and can answer questions about HPP.';
                    document.querySelector('.hpp-dtc-lets-connect_form .instructions').innerHTML = 'Fill out the form below to connect with an HPP STAR.';
                }
                if (step2OptionsSelected.includes(1)) {
                    document.querySelector('.hpp-dtc-lets-connect_form .connect-with-onesource').style.display = 'block';
                    document.querySelector('#question3 img').setAttribute('src', 'assets/media/sharon.png');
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
                    document.querySelector('#question3 img').setAttribute('src', 'assets/media/dave-sharon.png');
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
                    document.querySelector('#question3 img').setAttribute('src', 'assets/media/becky-juliana.png');
                    document.querySelector('#question3 p').innerHTML = "When we decided that Juliana was going to take STRENSIQ, and that we had to deliver it by injection, I think I was more nervous than Juliana was. We were trained at the doctor’s office, and I administered that first injection and Juliana didn’t bat an eyelash.” ";
                    document.querySelector('#question3 .autor').innerHTML = 'Becky, Caregiver HPP STAR and Juliana, who lives with HPP';

                    // Form header info
                    document.querySelector('.hpp-dtc-lets-connect_form .intro_infoTitle').innerHTML = 'Want information about starting treatment with strensiq?';
                    document.querySelector('.request-starter-kit .intro_subtitle').innerHTML = 'REQUEST A STARTER KIT';
                    document.querySelector('.request-starter-kit .intro_subtitleContent').innerHTML = 'Coping with HPP can be difficult but administering treatment shouldn’t have to be. The STRENSIQ Patient Starter Kit is equipped with tools to help familiarize you with STRENSIQ.';
                    document.querySelector('.hpp-dtc-lets-connect_form .instructions').innerHTML = 'Fill out the form below to request a STRENSIQ Patient Starter Kit if you have not already received one.';
                }

                if (step2OptionsSelected.length > 1) {
                    document.querySelector('#question3 img').setAttribute('src', 'assets/media/sharon.png');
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
                    document.querySelector('#question3 img').setAttribute('src', 'assets/media/becky.png');
                    document.querySelector('#question3 p').innerHTML = "I think the Peer Connects program is a nice way to communicate with patients on a one-on-one basis, hear their story, share our story, and really just help people through their diagnosis.”";
                    document.querySelector('#question3 .autor').innerHTML = 'Becky, Caregiver HPP STAR';

                    document.querySelector('.sign-up .intro_subtitle').innerHTML = 'SIGN UP FOR OUR PEER CONNECTS PROGRAM TO TALK TO SOMEONE WHO IS TREATING WITH STRENSIQ';
                    document.querySelector('.sign-up .intro_subtitleContent').innerHTML = 'Peer Connects is a phone-based program that matches you with an HPP STAR who will share their story with you and can answer questions about HPP.';
                    document.querySelector('.hpp-dtc-lets-connect_form .instructions').innerHTML = 'Fill out the form below to connect with an HPP STAR.';

                }
                if (step2OptionsSelected.includes(1)) {
                    document.querySelector('.hpp-dtc-lets-connect_form .attend-hpp').style.display = 'block';
                    document.querySelector('#question3 img').setAttribute('src', 'assets/media/sharon.png');
                    document.querySelector('#question3 p').innerHTML = "It’s just so important to have human connection. You can learn about the disease, you can read about it on the internet, but to actually talk to people who are educated about it and can guide you and comfort you is really so important.”";
                    document.querySelector('#question3 span').innerHTML = 'Sharon, HPP STAR';

                    document.querySelector('.attend-hpp .intro_subtitle').innerHTML = 'ATTEND AN HPP EDUCATIONAL EVENT';
                    document.querySelector('.attend-hpp .intro_subtitleContent').innerHTML = 'Register to attend an educational, no-cost HPP webinar and/or live event. You’ll hear from someone whose life has been impacted by HPP as well as a healthcare provider specializing in HPP.';
                    document.querySelector('.hpp-dtc-lets-connect_form .register-now').style.display = 'block';
                    document.querySelector('.hpp-dtc-lets-connect_form .content').style.display = 'none';
                }
                if (step2OptionsSelected.includes(2)) {
                    document.querySelector('.hpp-dtc-lets-connect_form .connect-with-onesource').style.display = 'block';
                    document.querySelector('#question3 img').setAttribute('src', 'assets/media/resource.png');
                    document.querySelector('#question3 p').innerHTML = "The case manager was great and asked a lot of great questions. It really gave me that opportunity to talk to somebody who knew what hypophosphatasia was.”";
                    document.querySelector('#question3 .autor').innerHTML = 'Ray, HPP STAR';

                    document.querySelector('.connect-with-onesource .intro_subtitle').innerHTML = 'CONNECT WITH ONESOURCE&trade;';
                    document.querySelector('.connect-with-onesource .intro_subtitleContent').innerHTML = 'OneSource™ is a complimentary, personalized patient support program offered by Alexion. When you enroll in the program, you’ll work with a dedicated team of people with expertise in rare conditions and health insurance.';
                    document.querySelector('.hpp-dtc-lets-connect_form .instructions').innerHTML = 'Fill out the form below to get in touch with a OneSource&trade; team member.	';
                }
                if (step2OptionsSelected.includes(3)) {
                    document.querySelector('.hpp-dtc-lets-connect_form .request-starter-kit').style.display = 'block';
                    document.querySelector('#question3 img').setAttribute('src', 'assets/media/becky-juliana.png');
                    document.querySelector('#question3 p').innerHTML = "When we decided that Juliana was going to take STRENSIQ, and that we had to deliver it by injection, I think I was more nervous than Juliana was. We were trained at the doctor’s office, and I administered that first injection and Juliana didn’t bat an eyelash.”";
                    document.querySelector('#question3 .autor').innerHTML = 'Becky, Caregiver HPP STAR and Juliana, who lives with HPP';

                    document.querySelector('.request-starter-kit .intro_subtitle').innerHTML = 'REQUEST A STARTER KIT';
                    document.querySelector('.request-starter-kit .intro_subtitleContent').innerHTML = 'Coping with HPP can be difficult but administering treatment shouldn’t have to be. The STRENSIQ Patient Starter Kit is equipped with tools to help familiarize you with STRENSIQ.';
                    document.querySelector('.hpp-dtc-lets-connect_form .instructions').innerHTML = 'Fill out the form below to request a STRENSIQ Patient Starter Kit if you have not already received one.';
                }
                if (step2OptionsSelected.length > 1) {
                    document.querySelector('#question3 img').setAttribute('src', 'assets/media/becky.png');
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
document.querySelectorAll('[data-step1]').forEach((el) => el.addEventListener('click', () => stepOneCard(el.dataset.step1)));
document.querySelectorAll('[data-step2]').forEach((el) => el.addEventListener('click', () => { const [p, c] = el.dataset.step2.split(',').map(Number); step2Card(p, c); }));
document.querySelector('[data-action="next"]')?.addEventListener('click', nextBtn);
document.querySelector('[data-action="prev"]')?.addEventListener('click', prevBtn);
document.querySelectorAll('form[data-submission="blocked"]').forEach((f) => f.addEventListener('submit', (e) => e.preventDefault()));
})();
