const tg = window.Telegram?.WebApp;
if (tg) {
  tg.expand();
}

// элементы
const titleEl = document.getElementById("title");
const subtitleEl = document.getElementById("subtitle");
const backBtn = document.getElementById("backBtn");

const infoBlock = document.getElementById("infoBlock");
const infoText = document.getElementById("infoText");

const dots = document.querySelectorAll(".dot");
const digitButtons = document.querySelectorAll(".key[data-digit]");
const backspaceButton = document.querySelector('.key[data-action="backspace"]');

// режим из query-парама: ?mode=enter — только экран входа
const params = new URLSearchParams(window.location.search);
const urlMode = params.get("mode"); // "enter" | null

// состояния
const STATE_NEW = "new";       // Введите новый PIN-код
const STATE_CONFIRM = "confirm"; // Повторите ваш PIN-код
const STATE_ENTER = "enter";     // Введите PIN-код (экран входа)

let state;
let pin = [];
let firstPin = null;

// если ?mode=enter — сразу экран входа
if (urlMode === "enter") {
  state = STATE_ENTER;
} else {
  state = STATE_NEW;
}

setupUiForState();

function setupUiForState() {
  pin = [];
  updateDots();

  if (state === STATE_NEW) {
    titleEl.textContent = "Введите новый PIN-код";
    subtitleEl.textContent = "4 цифры для защиты доступа к сервису";
    backBtn.style.display = "none";

    infoBlock.style.display = "block";
    infoText.innerHTML = "Вы будете вводить этот PIN-код<br />при каждом входе";
  }

  if (state === STATE_CONFIRM) {
    titleEl.textContent = "Повторите ваш PIN-код";
    subtitleEl.textContent = ""; // как на макете — только надпись выше
    backBtn.style.display = "inline-block";

    infoBlock.style.display = "block";
    infoText.innerHTML = "Вы будете вводить этот PIN-код<br />при каждом входе";
  }

  if (state === STATE_ENTER) {
    titleEl.textContent = "Введите PIN-код";
    subtitleEl.textContent =
      "Для доступа к вашему профилю введите 4-значный PIN-код, который вы задали ранее.\nПосле трёх неверных попыток ввод будет заблокирован на 1 час!";
    backBtn.style.display = "none";

    infoBlock.style.display = "none"; // на третьем экране такого блока нет
  }
}

backBtn.addEventListener("click", () => {
  // вернуться к первому экрану
  state = STATE_NEW;
  firstPin = null;
  setupUiForState();
});

function updateDots() {
  dots.forEach((dot, index) => {
    if (index < pin.length) {
      dot.classList.add("active");
    } else {
      dot.classList.remove("active");
    }
  });
}

function handleDigit(d) {
  if (pin.length >= 4) return;
  pin.push(d);
  updateDots();

  if (pin.length === 4) {
    const pinStr = pin.join("");

    if (state === STATE_NEW) {
      // запоминаем первый ввод и переходим к подтверждению
      firstPin = pinStr;
      state = STATE_CONFIRM;
      setupUiForState();
      return;
    }

    if (state === STATE_CONFIRM) {
      if (pinStr !== firstPin) {
        // PIN не совпал — очищаем и просим повторить ещё раз
        pin = [];
        updateDots();
        subtitleEl.textContent = "Коды не совпадают, попробуйте ещё раз.";
        return;
      }

      // PIN совпал — переходим на экран входа
      state = STATE_ENTER;
      setupUiForState();
      return;
    }

    if (state === STATE_ENTER) {
      // финальный ввод PIN — отправляем в Telegram
      if (tg) {
        // если firstPin не null — мы только что создаём PIN
        const payload = firstPin
          ? { action: "set_pin", pin: firstPin, last_entered: pinStr }
          : { action: "enter_pin", pin: pinStr };

        tg.sendData(JSON.stringify(payload));
        // по желанию можно сразу закрыть мини-апп:
        // tg.close();
      }
    }
  }
}

function handleBackspace() {
  if (!pin.length) return;
  pin.pop();
  updateDots();
}

digitButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    handleDigit(btn.dataset.digit);
  });
});

if (backspaceButton) {
  backspaceButton.addEventListener("click", handleBackspace);
}
