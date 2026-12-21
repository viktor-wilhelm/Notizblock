function openNav() {
    document.querySelectorAll('.partForBin, .backNotes').forEach(element => {
        let currentTransform = window.getComputedStyle(element).transform;
        if (currentTransform === 'none' || currentTransform === 'matrix(1, 0, 0, 1, 0, 0)') {
            element.style.transform = 'translateX(-64px)';
        } else {
            element.style.transform = 'translateX(0)';
        }
    });
    syncBurgerState();
}

function syncBurgerState() {
    let bin = document.querySelector('.partForBin');
    let isVisible = bin.style.transform !== 'translateX(-64px)';
    document.querySelector('.burgerButton').setAttribute('aria-expanded', isVisible);
}