const step1 = document.getElementById("step-1");
const step2 = document.getElementById("step-2");
const step3 = document.getElementById("step-3");
const step4 = document.getElementById("step-4");

const yesBtn = document.getElementById("yesBtn");
const noBtn = document.getElementById("noBtn");
const dateInput = document.getElementById("dateInput");
const dateNext = document.getElementById("dateNext");
const finalText = document.getElementById("finalText");

let selectedDate = "";
let noAttempts = 0;

function showStep(current, next) {
    current.classList.add("hidden");
    next.classList.remove("hidden");
}

yesBtn.addEventListener("click", () => {
    showStep(step1, step2);
});

noBtn.addEventListener("mouseenter", moveNoButton);
noBtn.addEventListener("click", moveNoButton);
noBtn.addEventListener("touchstart", moveNoButton);

function moveNoButton(event) {
    event.preventDefault();

    noAttempts++;

    if (noAttempts > 4) {
        noBtn.textContent = "Technisch nicht möglich";
        noBtn.disabled = true;
        noBtn.style.opacity = "0.45";
        noBtn.style.cursor = "not-allowed";
        return;
    }

    const maxX = 220;
    const maxY = 90;

    const randomX = Math.floor(Math.random() * maxX) - 110;
    const randomY = Math.floor(Math.random() * maxY) - 45;

    noBtn.style.transform = `translate(${randomX}px, ${randomY}px)`;
}

dateNext.addEventListener("click", () => {
    if (!dateInput.value) {
        alert("Bitte Datum auswählen. Der IT-Guy braucht klare Requirements.");
        return;
    }

    selectedDate = formatDate(dateInput.value);
    showStep(step2, step3);
});

document.querySelectorAll(".food").forEach(button => {
    button.addEventListener("click", () => {
        const food = button.textContent;

        finalText.textContent =
            `Okay, Date am ${selectedDate}. Wir gehen ${food} essen um 18:00 Uhr.`;

        showStep(step3, step4);
    });
});

function formatDate(value) {
    const date = new Date(value);
    return date.toLocaleDateString("de-DE", {
        weekday: "long",
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    });
}