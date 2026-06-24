function loadData(key, fallback) {
    try {
        let data = JSON.parse(localStorage.getItem(key));
        return data || fallback;
    } catch (e) {
        return fallback;
    }
}

let adminCode = "admin123";

let defaultServices = [
    { name: "Сартарошӣ", price: 30 },
    { name: "Fade", price: 40 },
    { name: "Ришгирӣ", price: 20 },
    { name: "Мӯй + Риш", price: 55 }
];

let defaultUstos = [
    {
        id: "usto1",
        name: "Усто 1",
        phone: "+992900000001",
        address: "Душанбе, Сино, назди бозор",
        dushanbeCity: "0000 0000 0001",
        alif: "1111 1111 1111",
        rating: 4.8,
        cancelCount: 0,
        password: "usto1",
        times: ["10:00", "11:00", "12:00", "14:00", "15:00"],
        services: JSON.parse(JSON.stringify(defaultServices))
    },
    {
        id: "usto2",
        name: "Усто 2",
        phone: "+992900000002",
        address: "Душанбе, Фирдавсӣ, кӯчаи марказӣ",
        dushanbeCity: "0000 0000 0002",
        alif: "2222 2222 2222",
        rating: 3.6,
        cancelCount: 0,
        password: "usto2",
        times: ["10:00", "11:00", "12:00", "14:00", "15:00"],
        services: JSON.parse(JSON.stringify(defaultServices))
    },
    {
        id: "usto3",
        name: "Усто 3",
        phone: "+992900000003",
        address: "Душанбе, Шоҳмансур, назди мактаб",
        dushanbeCity: "0000 0000 0003",
        alif: "3333 3333 3333",
        rating: 2.8,
        cancelCount: 0,
        password: "usto3",
        times: ["09:00", "10:00", "12:00", "13:00", "16:00"],
        services: JSON.parse(JSON.stringify(defaultServices))
    }
];

let ustos = loadData("ustos", defaultUstos);
let accounts = loadData("accounts", []);
let orders = loadData("orders", []);

let generatedSmsCode = "";
let userPhone = "";
let userName = "";
let selectedUstoId = "";
let selectedService = "";
let selectedPrice = 0;
let selectedTime = "";
let currentUstoId = "";
let smsMode = "login";
let currentOrderIndex = -1;
let selectedPaymentMethod = "";
let currentClientChatOrderIndex = -1;
let currentUstoChatOrderIndex = -1;

let deviceId = localStorage.getItem("deviceId");

if (!deviceId) {
    deviceId = "device_" + Date.now() + "_" + Math.floor(Math.random() * 999999);
    localStorage.setItem("deviceId", deviceId);
}

normalizeOldData();
startAppStats();

window.onload = function() {
    let phoneInput = document.getElementById("phone");

    if (phoneInput) {
        phoneInput.value = "";
    }

    showClientUstos();
    updateAdminPanel();
    setProgress(1);

    if (localStorage.getItem("theme") === "dark") {
        document.body.classList.add("dark-mode");
    }
};

setInterval(function() {
    heartbeatOnline();
    updateAdminPanel();
}, 10000);

function notify(text) {
    let toast = document.getElementById("toast");

    if (!toast) {
        alert(text);
        return;
    }

    toast.innerText = text;
    toast.classList.remove("hidden");

    setTimeout(function() {
        toast.classList.add("hidden");
    }, 2500);
}

function normalizeOldData() {
    ustos.forEach(function(usto, index) {
        if (!usto.id) usto.id = "usto_" + Date.now() + "_" + index;
        if (!usto.phone) usto.phone = "";
        if (!usto.address) usto.address = "Адрес нест";
        if (!usto.dushanbeCity) usto.dushanbeCity = "";
        if (!usto.alif) usto.alif = "";
        if (!usto.password) usto.password = "usto" + (index + 1);
        if (!usto.times) usto.times = ["10:00", "11:00", "12:00", "14:00", "15:00"];
        if (!usto.services) usto.services = JSON.parse(JSON.stringify(defaultServices));
        if (usto.rating === undefined) usto.rating = 4.5;
        if (usto.cancelCount === undefined) usto.cancelCount = 0;
    });

    orders.forEach(function(order, index) {
        if (!order.id) order.id = "order_" + Date.now() + "_" + index;
        if (!order.paymentStatus) order.paymentStatus = "waiting";
        if (!order.paymentMethod) order.paymentMethod = "";
        if (!order.checkData) order.checkData = "";
        if (!order.checkName) order.checkName = "";
        if (!order.messages) order.messages = [];
        if (order.cancelled === undefined) order.cancelled = false;
        if (order.ratingDecreased === undefined) order.ratingDecreased = false;
    });

    saveUstos();
    saveOrders();
}

function saveUstos() {
    localStorage.setItem("ustos", JSON.stringify(ustos));
}

function saveAccounts() {
    localStorage.setItem("accounts", JSON.stringify(accounts));
}

function saveOrders() {
    localStorage.setItem("orders", JSON.stringify(orders));
}

function getToday() {
    let d = new Date();
    let y = d.getFullYear();
    let m = String(d.getMonth() + 1).padStart(2, "0");
    let day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
}

function getNowTime() {
    let d = new Date();
    let h = String(d.getHours()).padStart(2, "0");
    let m = String(d.getMinutes()).padStart(2, "0");
    return h + ":" + m;
}

function findUsto(id) {
    return ustos.find(function(usto) {
        return usto.id === id;
    });
}

function findAccount(phone) {
    return accounts.find(function(account) {
        return account.phone === phone;
    });
}

function getStats() {
    return loadData("appStats", {
        visits: 0,
        devices: {},
        sessions: {}
    });
}

function saveStats(stats) {
    localStorage.setItem("appStats", JSON.stringify(stats));
}

function startAppStats() {
    let stats = getStats();

    stats.visits = Number(stats.visits || 0) + 1;

    if (!stats.devices[deviceId]) {
        stats.devices[deviceId] = {
            firstSeen: Date.now()
        };
    }

    stats.sessions[deviceId] = {
        lastSeen: Date.now()
    };

    saveStats(stats);
}

function heartbeatOnline() {
    let stats = getStats();

    if (!stats.sessions) stats.sessions = {};

    stats.sessions[deviceId] = {
        lastSeen: Date.now()
    };

    saveStats(stats);
}

function getOnlineCount() {
    let stats = getStats();
    let now = Date.now();
    let count = 0;

    Object.keys(stats.sessions || {}).forEach(function(id) {
        if (now - stats.sessions[id].lastSeen < 45000) {
            count++;
        }
    });

    return count;
}

function getRatingText(rating) {
    return Number(rating || 0).toFixed(1);
}

function getRatingStars(rating) {
    let fullStars = Math.round(Number(rating || 0));
    let stars = "";

    for (let i = 1; i <= 5; i++) {
        if (i <= fullStars) {
            stars += "⭐";
        } else {
            stars += "☆";
        }
    }

    return stars;
}

function decreaseUstoRating(ustoId) {
    let usto = findUsto(ustoId);

    if (!usto) return;

    usto.cancelCount = Number(usto.cancelCount || 0) + 1;
    usto.rating = Number(usto.rating || 0) - 0.1;

    if (usto.rating < 0) {
        usto.rating = 0;
    }

    usto.rating = Number(usto.rating.toFixed(1));
    saveUstos();
}

function setProgress(step) {
    let steps = document.querySelectorAll(".progress-step");

    steps.forEach(function(item, index) {
        if (index < step) {
            item.classList.add("active");
        } else {
            item.classList.remove("active");
        }
    });
}

function hideTopButtons() {
    let top = document.getElementById("topButtons");
    let cool = document.getElementById("coolPanel");

    if (top) top.classList.add("hidden");
    if (cool) cool.classList.add("hidden");
}

function showTopButtons() {
    let top = document.getElementById("topButtons");
    let cool = document.getElementById("coolPanel");
    let progress = document.getElementById("progressBox");

    if (top) top.classList.remove("hidden");
    if (cool) cool.classList.remove("hidden");
    if (progress) progress.classList.remove("hidden");
}

function hideAll() {
    let ids = [
        "stepPhone",
        "stepSms",
        "stepRegisterPassword",
        "stepLoginPassword",
        "stepResetPassword",
        "stepName",
        "stepUsto",
        "stepService",
        "stepTime",
        "stepPayment",
        "clientChatPanel",
        "result",
        "adminLogin",
        "adminPanel",
        "ustoLogin",
        "ustoPanel"
    ];

    ids.forEach(function(id) {
        let el = document.getElementById(id);

        if (el) {
            el.classList.add("hidden");
        }
    });
}

function backHome() {
    hideAll();
    showTopButtons();
    setProgress(1);
    document.getElementById("stepPhone").classList.remove("hidden");
}

function normalizePhone() {
    let phoneInput = document.getElementById("phone").value.trim();
    let onlyNumbers = phoneInput.replace(/\D/g, "");

    if (onlyNumbers.length !== 9) {
        notify("Рақам бояд 9 рақам бошад. Мисол: 921234567");
        return "";
    }

    return "+992" + onlyNumbers;
}

function makeSmsCode() {
    generatedSmsCode = String(Math.floor(1000 + Math.random() * 9000));
}

function sendSms() {
    let phone = normalizePhone();

    if (phone === "") return;

    userPhone = phone;
    smsMode = "login";

    makeSmsCode();

    hideAll();
    hideTopButtons();
    setProgress(1);

    document.getElementById("smsInfo").innerHTML =
        "SMS demo код: <b>" + generatedSmsCode + "</b>";

    document.getElementById("stepSms").classList.remove("hidden");
}

function forgotPasswordStart() {
    let phone = normalizePhone();

    if (phone === "") return;

    let account = findAccount(phone);

    if (!account) {
        notify("Бо ин номер аккаунт нест. Аввал регистрация кунед.");
        return;
    }

    userPhone = phone;
    smsMode = "reset";

    makeSmsCode();

    hideAll();
    hideTopButtons();
    setProgress(1);

    document.getElementById("smsInfo").innerHTML =
        "SMS demo код: <b>" + generatedSmsCode + "</b>";

    document.getElementById("stepSms").classList.remove("hidden");
}

function checkSms() {
    let code = document.getElementById("smsCode").value.trim();

    if (code !== generatedSmsCode) {
        notify("Коди SMS нодуруст аст!");
        return;
    }

    let account = findAccount(userPhone);

    hideAll();

    if (smsMode === "reset") {
        document.getElementById("stepResetPassword").classList.remove("hidden");
        return;
    }

    if (account) {
        document.getElementById("stepLoginPassword").classList.remove("hidden");
    } else {
        document.getElementById("stepRegisterPassword").classList.remove("hidden");
    }
}

function registerAccount() {
    let pass1 = document.getElementById("newPassword").value.trim();
    let pass2 = document.getElementById("newPassword2").value.trim();

    if (pass1.length < 4) {
        notify("Парол камаш 4 ҳарф ё рақам бошад!");
        return;
    }

    if (pass1 !== pass2) {
        notify("Паролҳо якхела нестанд!");
        return;
    }

    if (findAccount(userPhone)) {
        notify("Бо ин номер аллакай аккаунт ҳаст!");
        return;
    }

    accounts.push({
        phone: userPhone,
        password: pass1,
        name: "",
        deviceId: deviceId,
        loggedIn: true,
        createdAt: Date.now()
    });

    saveAccounts();

    hideAll();
    document.getElementById("stepName").classList.remove("hidden");
}

function loginAccount() {
    let pass = document.getElementById("loginPassword").value.trim();
    let account = findAccount(userPhone);

    if (!account) {
        notify("Аккаунт ёфт нашуд!");
        return;
    }

    if (account.password !== pass) {
        notify("Парол нодуруст аст!");
        return;
    }

    if (account.loggedIn === true && account.deviceId !== deviceId) {
        notify("Ин аккаунт аллакай дар дигар телефон кушода аст!");
        return;
    }

    account.loggedIn = true;
    account.deviceId = deviceId;

    saveAccounts();

    userName = account.name;

    hideAll();

    if (userName === "") {
        document.getElementById("stepName").classList.remove("hidden");
    } else {
        setProgress(2);
        document.getElementById("stepUsto").classList.remove("hidden");
        showClientUstos();
    }
}

function resetPassword() {
    let pass1 = document.getElementById("resetPassword").value.trim();
    let pass2 = document.getElementById("resetPassword2").value.trim();

    if (pass1.length < 4) {
        notify("Парол камаш 4 ҳарф ё рақам бошад!");
        return;
    }

    if (pass1 !== pass2) {
        notify("Паролҳо якхела нестанд!");
        return;
    }

    let account = findAccount(userPhone);

    if (!account) {
        notify("Аккаунт ёфт нашуд!");
        return;
    }

    account.password = pass1;
    account.loggedIn = true;
    account.deviceId = deviceId;

    saveAccounts();

    userName = account.name;

    hideAll();

    if (userName === "") {
        document.getElementById("stepName").classList.remove("hidden");
    } else {
        setProgress(2);
        document.getElementById("stepUsto").classList.remove("hidden");
        showClientUstos();
    }
}

function saveName() {
    let name = document.getElementById("userName").value.trim();

    if (name === "") {
        notify("Номи худро нависед!");
        return;
    }

    userName = name;

    let account = findAccount(userPhone);

    if (account) {
        account.name = userName;
        saveAccounts();
    }

    hideAll();
    setProgress(2);
    document.getElementById("stepUsto").classList.remove("hidden");
    showClientUstos();
}

function logoutUser() {
    let account = findAccount(userPhone);

    if (account) {
        account.loggedIn = false;
        saveAccounts();
    }

    userPhone = "";
    userName = "";
    selectedUstoId = "";
    selectedService = "";
    selectedPrice = 0;
    selectedTime = "";

    backHome();
}

function createUstoCard(usto) {
    let rating = Number(usto.rating || 0);
    let ratingClass = rating < 3 ? "rating rating-low" : "rating";
    let badgeClass = rating < 3 ? "usto-badge low-badge" : "usto-badge";
    let badgeText = rating < 3 ? "Рейтинг паст" : "Онлайн қабул мекунад";

    if (rating >= 4.7) {
        badgeClass = "usto-badge best-badge";
        badgeText = "🏆 Беҳтарин усто";
    }

    return `
        <div class="service-card">
            <div class="service-icon">💈</div>
            <span class="${badgeClass}">${badgeText}</span>
            <h3>${usto.name}</h3>
            <div class="${ratingClass}">${getRatingStars(rating)} ${getRatingText(rating)}</div>
            <p><b>Адрес:</b> ${usto.address}</p>
            <p><b>Телефон:</b> ${usto.phone || "нест"}</p>
            <p><b>Отмена:</b> ${usto.cancelCount || 0} маротиба</p>
            <button onclick="selectUsto('${usto.id}')">Интихоб</button>
        </div>
    `;
}

function showClientUstos() {
    let goodBox = document.getElementById("clientUstoBox");
    let lowBox = document.getElementById("lowRatingUstoBox");
    let lowSection = document.getElementById("lowRatingSection");

    if (!goodBox || !lowBox || !lowSection) return;

    let searchInput = document.getElementById("searchUstoInput");
    let searchText = "";

    if (searchInput) {
        searchText = searchInput.value.toLowerCase().trim();
    }

    let filteredUstos = ustos.filter(function(usto) {
        let name = (usto.name || "").toLowerCase();
        let address = (usto.address || "").toLowerCase();
        return name.includes(searchText) || address.includes(searchText);
    });

    let goodUstos = filteredUstos
        .filter(function(usto) {
            return Number(usto.rating || 0) >= 3;
        })
        .sort(function(a, b) {
            return Number(b.rating || 0) - Number(a.rating || 0);
        });

    let lowUstos = filteredUstos
        .filter(function(usto) {
            return Number(usto.rating || 0) < 3;
        })
        .sort(function(a, b) {
            return Number(b.rating || 0) - Number(a.rating || 0);
        });

    goodBox.innerHTML = "";
    lowBox.innerHTML = "";

    if (goodUstos.length === 0) {
        goodBox.innerHTML = `
            <div class="service-card">
                <div class="service-icon">😕</div>
                <h3>Устои рейтинги хуб ёфт нашуд</h3>
                <p>Ном ё адресро дигар хел навис.</p>
            </div>
        `;
    }

    goodUstos.forEach(function(usto) {
        goodBox.innerHTML += createUstoCard(usto);
    });

    if (lowUstos.length > 0) {
        lowSection.classList.remove("hidden");

        lowUstos.forEach(function(usto) {
            lowBox.innerHTML += createUstoCard(usto);
        });
    } else {
        lowSection.classList.add("hidden");
    }
}

function selectUsto(id) {
    selectedUstoId = id;

    let usto = findUsto(id);

    document.getElementById("selectedUstoText").innerText =
        "Усто интихоб шуд: " + usto.name +
        " | Рейтинг: " + getRatingText(usto.rating) +
        " | Адрес: " + usto.address;

    hideAll();
    setProgress(2);
    document.getElementById("stepService").classList.remove("hidden");

    showServiceCards();
}

function showServiceCards() {
    let box = document.getElementById("serviceBox");
    let usto = findUsto(selectedUstoId);

    if (!box || !usto) return;

    box.innerHTML = "";

    usto.services.forEach(function(service, index) {
        box.innerHTML += `
            <div class="service-card">
                <div class="service-icon">✂️</div>
                <h3>${service.name}</h3>
                <p><b>${service.price} сомонӣ</b></p>
                <button onclick="selectService(${index})">Интихоб</button>
            </div>
        `;
    });
}

function selectService(index) {
    let usto = findUsto(selectedUstoId);

    selectedService = usto.services[index].name;
    selectedPrice = usto.services[index].price;

    document.getElementById("selectedInfo").innerText =
        usto.name + " | " + selectedService + " | " + selectedPrice + " сомонӣ";

    hideAll();
    setProgress(3);
    document.getElementById("stepTime").classList.remove("hidden");

    showTimes();
}

function showTimes() {
    let box = document.getElementById("timesBox");
    let today = getToday();
    let usto = findUsto(selectedUstoId);

    if (!box || !usto) return;

    box.innerHTML = "";

    usto.times.forEach(function(time) {
        let busy = orders.some(function(order) {
            return order.date === today &&
                   order.ustoId === selectedUstoId &&
                   order.time === time &&
                   order.cancelled !== true;
        });

        if (busy) {
            box.innerHTML += `<button class="busy" disabled>${time} - банд</button>`;
        } else {
            box.innerHTML += `<button onclick="selectTime(this, '${time}')">${time}</button>`;
        }
    });
}

function selectTime(button, time) {
    let today = getToday();

    let busy = orders.some(function(order) {
        return order.date === today &&
               order.ustoId === selectedUstoId &&
               order.time === time &&
               order.cancelled !== true;
    });

    if (busy) {
        notify("Ин вақт аллакай банд аст!");
        showTimes();
        return;
    }

    document.querySelectorAll(".times button").forEach(function(btn) {
        btn.classList.remove("active");
    });

    button.classList.add("active");
    selectedTime = time;
}

function bookNow() {
    let today = getToday();

    if (selectedTime === "") {
        notify("Вақтро интихоб кунед!");
        return;
    }

    let busy = orders.some(function(order) {
        return order.date === today &&
               order.ustoId === selectedUstoId &&
               order.time === selectedTime &&
               order.cancelled !== true;
    });

    if (busy) {
        notify("Ин вақтро дигар одам гирифт!");
        showTimes();
        return;
    }

    let usto = findUsto(selectedUstoId);

    let order = {
        id: "order_" + Date.now(),
        date: today,
        ustoId: selectedUstoId,
        ustoName: usto.name,
        ustoRatingAtOrder: Number(usto.rating || 0),
        name: userName,
        phone: userPhone,
        service: selectedService,
        price: selectedPrice,
        time: selectedTime,
        cancelled: false,
        ratingDecreased: false,
        paymentStatus: "waiting",
        paymentMethod: "",
        checkData: "",
        checkName: "",
        messages: []
    };

    orders.push(order);
    saveOrders();

    currentOrderIndex = orders.length - 1;
    selectedPaymentMethod = "";

    hideAll();
    setProgress(3);
    document.getElementById("stepPayment").classList.remove("hidden");

    showPaymentPage();

    selectedTime = "";

    updateAdminPanel();
    updateUstoPanel();
}

function showPaymentPage() {
    let order = orders[currentOrderIndex];
    let usto = findUsto(order.ustoId);

    document.getElementById("paymentOrderInfo").innerText =
        order.ustoName + " | " + order.service + " | " + order.time;

    document.getElementById("paymentPriceInfo").innerText =
        "Нарх: " + order.price + " сомонӣ | Адрес: " + usto.address;

    document.getElementById("paymentInfoBox").innerHTML =
        "<p>Аввал методи оплатаро интихоб кунед.</p>";

    document.getElementById("paymentCheckInput").value = "";

    document.getElementById("btnDushanbeCity").classList.remove("active-pay");
    document.getElementById("btnAlif").classList.remove("active-pay");
}

function selectPaymentMethod(method) {
    if (currentOrderIndex < 0) return;

    selectedPaymentMethod = method;

    let order = orders[currentOrderIndex];
    let usto = findUsto(order.ustoId);

    document.getElementById("btnDushanbeCity").classList.remove("active-pay");
    document.getElementById("btnAlif").classList.remove("active-pay");

    let title = "";
    let number = "";

    if (method === "dushanbeCity") {
        title = "Душанбе Сити";
        number = usto.dushanbeCity || "Рақам гузошта нашудааст";
        document.getElementById("btnDushanbeCity").classList.add("active-pay");
    }

    if (method === "alif") {
        title = "Алиф";
        number = usto.alif || "Рақам гузошта нашудааст";
        document.getElementById("btnAlif").classList.add("active-pay");
    }

    document.getElementById("paymentInfoBox").innerHTML = `
        <p><b>Метод:</b> ${title}</p>
        <p>Ба ҳамин рақам пулро гузаронед:</p>
        <div class="payment-number">${number}</div>
        <p><b>Сумма:</b> ${order.price} сомонӣ</p>
    `;
}

function confirmPayment() {
    if (currentOrderIndex < 0) {
        notify("Заказ ёфт нашуд!");
        return;
    }

    if (selectedPaymentMethod === "") {
        notify("Аввал Душанбе Сити ё Алифро интихоб кунед!");
        return;
    }

    let input = document.getElementById("paymentCheckInput");

    if (!input.files || input.files.length === 0) {
        notify("Чек ё скриншоти оплатаро гузоред!");
        return;
    }

    let file = input.files[0];
    let reader = new FileReader();

    reader.onload = function(e) {
        let order = orders[currentOrderIndex];

        order.paymentStatus = "paid";
        order.paymentMethod = selectedPaymentMethod;
        order.checkData = e.target.result;
        order.checkName = file.name;

        saveOrders();

        updateAdminPanel();
        updateUstoPanel();

        hideAll();
        setProgress(4);

        let result = document.getElementById("result");
        result.classList.remove("hidden");

        result.innerHTML = `
            <h3>✅ Навбати шумо қабул шуд ва оплата фиристода шуд!</h3>
            <p><b>Ном:</b> ${order.name}</p>
            <p><b>Телефон:</b> ${order.phone}</p>
            <p><b>Усто:</b> ${order.ustoName}</p>
            <p><b>Хизмат:</b> ${order.service}</p>
            <p><b>Нарх:</b> ${order.price} сомонӣ</p>
            <p><b>Вақт:</b> ${order.time}</p>
            <p><b>Оплата:</b> Оплачено</p>
            <button class="main-btn" onclick="openClientChatFromResult()">Чат бо усто</button>
            <button onclick="backHome()">Ба саҳифаи аввал</button>
        `;

        notify("Оплата фиристода шуд. Акнун бо усто чат карда метавонӣ.");
    };

    reader.readAsDataURL(file);
}

function openClientChatFromResult() {
    currentClientChatOrderIndex = currentOrderIndex;
    hideAll();
    document.getElementById("clientChatPanel").classList.remove("hidden");
    renderClientChat();
}

function renderClientChat() {
    let order = orders[currentClientChatOrderIndex];

    if (!order) return;

    document.getElementById("clientChatTitle").innerText =
        "Чат бо " + order.ustoName;

    let box = document.getElementById("clientChatMessages");
    box.innerHTML = "";

    if (!order.messages || order.messages.length === 0) {
        box.innerHTML = `<p class="empty-text">Ҳоло паём нест. Ба усто навис.</p>`;
        return;
    }

    order.messages.forEach(function(msg) {
        box.innerHTML += `
            <div class="message ${msg.from}">
                ${msg.text}
                <small>${msg.time}</small>
            </div>
        `;
    });

    box.scrollTop = box.scrollHeight;
}

function sendClientMessage() {
    let input = document.getElementById("clientChatInput");
    let text = input.value.trim();

    if (text === "") return;

    let order = orders[currentClientChatOrderIndex];

    if (!order) return;

    if (!order.messages) order.messages = [];

    order.messages.push({
        from: "client",
        text: text,
        time: getNowTime()
    });

    saveOrders();

    input.value = "";

    renderClientChat();
    updateUstoPanel();
}

function backToTime() {
    hideAll();
    setProgress(3);
    document.getElementById("stepTime").classList.remove("hidden");
}

function backToPhone() {
    hideAll();
    hideTopButtons();
    setProgress(1);
    document.getElementById("stepPhone").classList.remove("hidden");
}

function backToUsto() {
    hideAll();
    setProgress(2);
    document.getElementById("stepUsto").classList.remove("hidden");
    showClientUstos();
}

function backToService() {
    hideAll();
    setProgress(2);
    document.getElementById("stepService").classList.remove("hidden");
}

function openAdmin() {
    hideAll();
    hideTopButtons();

    let progress = document.getElementById("progressBox");
    if (progress) progress.classList.add("hidden");

    document.getElementById("adminLogin").classList.remove("hidden");
}

function loginAdmin() {
    let pass = document.getElementById("adminPassword").value.trim();

    if (pass === adminCode) {
        hideAll();
        document.getElementById("adminPanel").classList.remove("hidden");
        updateAdminPanel();
    } else {
        notify("Коди Admin нодуруст аст!");
    }
}

function updateAdminPanel() {
    let table = document.getElementById("adminTable");

    if (!table) return;

    table.innerHTML = "";

    let active = orders.filter(function(order) {
        return order.cancelled !== true;
    });

    let cancelled = orders.filter(function(order) {
        return order.cancelled === true;
    });

    let paid = orders.filter(function(order) {
        return order.paymentStatus === "paid";
    });

    orders.forEach(function(order, index) {
        let status = "Фаъол";
        let statusClass = "status-active";

        if (order.cancelled === true) {
            status = "Отмена шуд";
            statusClass = "status-cancel";
        }

        let payText = `<span class="status-wait">Интизор</span>`;

        if (order.paymentStatus === "paid") {
            payText = `<span class="status-paid">Оплачено</span>`;
        }

        let check = "Нест";

        if (order.checkData) {
            check = `<img class="check-img" src="${order.checkData}" alt="check">`;
        }

        let usto = findUsto(order.ustoId);
        let rating = usto ? getRatingText(usto.rating) : getRatingText(order.ustoRatingAtOrder);

        table.innerHTML += `
            <tr>
                <td>${index + 1}</td>
                <td>${order.date}</td>
                <td>${order.ustoName}</td>
                <td>⭐ ${rating}</td>
                <td>${order.name}</td>
                <td>${order.phone}</td>
                <td>${order.service}</td>
                <td>${order.price} сомонӣ</td>
                <td>${order.time}</td>
                <td>${payText}</td>
                <td>${check}</td>
                <td class="${statusClass}">${status}</td>
            </tr>
        `;
    });

    let stats = getStats();

    document.getElementById("registeredUsersCount").innerText = accounts.length;
    document.getElementById("onlineUsersCount").innerText = getOnlineCount();
    document.getElementById("appVisitsCount").innerText = stats.visits || 0;
    document.getElementById("mastersCount").innerText = ustos.length;

    document.getElementById("allOrdersCount").innerText = orders.length;
    document.getElementById("activeOrdersCount").innerText = active.length;
    document.getElementById("cancelOrdersCount").innerText = cancelled.length;
    document.getElementById("paidOrdersCount").innerText = paid.length;

    showAdminUstos();
}

function saveAdminUsto() {
    let editId = document.getElementById("editUstoId").value.trim();
    let name = document.getElementById("adminUstoName").value.trim();
    let phone = document.getElementById("adminUstoPhone").value.trim();
    let password = document.getElementById("adminUstoPassword").value.trim();
    let address = document.getElementById("adminUstoAddress").value.trim();
    let dushanbeCity = document.getElementById("adminUstoDushanbeCity").value.trim();
    let alif = document.getElementById("adminUstoAlif").value.trim();
    let rating = Number(document.getElementById("adminUstoRating").value);

    if (name === "" || password === "" || address === "") {
        notify("Ном, парол ва адресро пур кунед!");
        return;
    }

    if (isNaN(rating) || rating < 0 || rating > 5) {
        rating = 4.5;
    }

    if (editId === "") {
        ustos.push({
            id: "usto_" + Date.now(),
            name: name,
            phone: phone,
            password: password,
            address: address,
            dushanbeCity: dushanbeCity,
            alif: alif,
            rating: Number(rating.toFixed(1)),
            cancelCount: 0,
            times: ["10:00", "11:00", "12:00", "14:00", "15:00"],
            services: JSON.parse(JSON.stringify(defaultServices))
        });

        notify("Усто добавит шуд!");
    } else {
        let usto = findUsto(editId);

        if (!usto) return;

        usto.name = name;
        usto.phone = phone;
        usto.password = password;
        usto.address = address;
        usto.dushanbeCity = dushanbeCity;
        usto.alif = alif;
        usto.rating = Number(rating.toFixed(1));

        orders.forEach(function(order) {
            if (order.ustoId === usto.id) {
                order.ustoName = usto.name;
            }
        });

        saveOrders();
        notify("Маълумоти усто иваз шуд!");
    }

    saveUstos();
    clearAdminUstoForm();
    showAdminUstos();
    showClientUstos();
    updateAdminPanel();
}

function showAdminUstos() {
    let box = document.getElementById("adminUstoList");

    if (!box) return;

    box.innerHTML = "";

    if (ustos.length === 0) {
        box.innerHTML = `<p class="empty-text">Ҳоло усто нест</p>`;
        return;
    }

    let sorted = [...ustos].sort(function(a, b) {
        return Number(b.rating || 0) - Number(a.rating || 0);
    });

    sorted.forEach(function(usto) {
        box.innerHTML += `
            <div class="master-item">
                <h4>💈 ${usto.name}</h4>
                <p><b>Рейтинг:</b> ${getRatingStars(usto.rating)} ${getRatingText(usto.rating)}</p>
                <p><b>Отмена:</b> ${usto.cancelCount || 0} маротиба</p>
                <p><b>Телефон:</b> ${usto.phone || "нест"}</p>
                <p><b>Адрес:</b> ${usto.address}</p>
                <p><b>Душанбе Сити:</b> ${usto.dushanbeCity || "нест"}</p>
                <p><b>Алиф:</b> ${usto.alif || "нест"}</p>
                <p><b>Парол:</b> ${usto.password}</p>

                <div class="master-actions">
                    <button onclick="editAdminUsto('${usto.id}')">Иваз</button>
                    <button class="cancel-btn" onclick="deleteAdminUsto('${usto.id}')">Удалить</button>
                </div>
            </div>
        `;
    });
}

function editAdminUsto(id) {
    let usto = findUsto(id);

    if (!usto) return;

    document.getElementById("editUstoId").value = usto.id;
    document.getElementById("adminUstoName").value = usto.name;
    document.getElementById("adminUstoPhone").value = usto.phone || "";
    document.getElementById("adminUstoPassword").value = usto.password;
    document.getElementById("adminUstoAddress").value = usto.address;
    document.getElementById("adminUstoDushanbeCity").value = usto.dushanbeCity || "";
    document.getElementById("adminUstoAlif").value = usto.alif || "";
    document.getElementById("adminUstoRating").value = getRatingText(usto.rating);

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

function deleteAdminUsto(id) {
    let ask = confirm("Ин усто удалит шавад?");

    if (!ask) return;

    ustos = ustos.filter(function(usto) {
        return usto.id !== id;
    });

    saveUstos();
    showAdminUstos();
    showClientUstos();

    notify("Усто удалит шуд!");
}

function clearAdminUstoForm() {
    document.getElementById("editUstoId").value = "";
    document.getElementById("adminUstoName").value = "";
    document.getElementById("adminUstoPhone").value = "";
    document.getElementById("adminUstoPassword").value = "";
    document.getElementById("adminUstoAddress").value = "";
    document.getElementById("adminUstoDushanbeCity").value = "";
    document.getElementById("adminUstoAlif").value = "";
    document.getElementById("adminUstoRating").value = "";
}

function clearOrders() {
    let ask = confirm("Ҳамаи заказҳо тоза шаванд?");

    if (!ask) return;

    orders = [];
    saveOrders();
    updateAdminPanel();
    updateUstoPanel();
    notify("Заказҳо тоза шуданд!");
}

function openUsto() {
    hideAll();
    hideTopButtons();

    let progress = document.getElementById("progressBox");
    if (progress) progress.classList.add("hidden");

    document.getElementById("ustoLogin").classList.remove("hidden");
}

function loginUsto() {
    let pass = document.getElementById("ustoPassword").value.trim();

    let found = ustos.find(function(usto) {
        return usto.password === pass;
    });

    if (!found) {
        notify("Пароли Usto нодуруст аст!");
        return;
    }

    currentUstoId = found.id;

    hideAll();
    document.getElementById("ustoPanel").classList.remove("hidden");

    document.getElementById("ustoTitle").innerText = "Панели " + found.name;
    document.getElementById("ustoRatingText").innerText =
        getRatingStars(found.rating) + " " + getRatingText(found.rating);

    document.getElementById("workTimesInput").value = found.times.join(", ");
    document.getElementById("ustoDushanbeCityInput").value = found.dushanbeCity || "";
    document.getElementById("ustoAlifInput").value = found.alif || "";
    document.getElementById("ustoAddressInput").value = found.address || "";

    showServiceInputs();
    updateUstoPanel();
}

function saveUstoPaymentInfo() {
    let usto = findUsto(currentUstoId);

    if (!usto) return;

    usto.dushanbeCity = document.getElementById("ustoDushanbeCityInput").value.trim();
    usto.alif = document.getElementById("ustoAlifInput").value.trim();
    usto.address = document.getElementById("ustoAddressInput").value.trim();

    saveUstos();
    showClientUstos();
    updateAdminPanel();

    notify("Маълумоти оплата нигоҳ дошта шуд!");
}

function updateUstoPanel() {
    updateUstoOrders();
    updateUstoChecks();
    updateUstoChatUsers();

    let usto = findUsto(currentUstoId);

    if (usto) {
        document.getElementById("ustoRatingText").innerText =
            getRatingStars(usto.rating) + " " + getRatingText(usto.rating);
    }
}

function updateUstoOrders() {
    let box = document.getElementById("ustoOrders");

    if (!box || currentUstoId === "") return;

    box.innerHTML = "";

    let today = getToday();

    let todayOrders = orders.filter(function(order) {
        return order.date === today && order.ustoId === currentUstoId;
    });

    if (todayOrders.length === 0) {
        box.innerHTML = "<p class='empty-text'>Имрӯз заказ нест.</p>";
        return;
    }

    todayOrders.forEach(function(order) {
        let index = orders.indexOf(order);
        let cardClass = "order-card";
        let status = "Фаъол";
        let button = `<button class="cancel-btn" onclick="cancelOrder(${index})">Отмена</button>`;

        if (order.cancelled === true) {
            cardClass = "order-card cancelled";
            status = "Отмена шуд";
            button = "";
        }

        let pay = order.paymentStatus === "paid" ? "Оплачено" : "Интизор";

        box.innerHTML += `
            <div class="${cardClass}">
                <p><b>Ном:</b> ${order.name}</p>
                <p><b>Телефон:</b> ${order.phone}</p>
                <p><b>Хизмат:</b> ${order.service}</p>
                <p><b>Нарх:</b> ${order.price} сомонӣ</p>
                <p><b>Вақт:</b> ${order.time}</p>
                <p><b>Оплата:</b> ${pay}</p>
                <p><b>Статус:</b> ${status}</p>
                <button class="main-btn" onclick="openUstoChat(${index})">Чат бо клиент</button>
                ${button}
            </div>
        `;
    });
}

function updateUstoChecks() {
    let box = document.getElementById("ustoPaymentChecks");

    if (!box || currentUstoId === "") return;

    let paidOrders = orders.filter(function(order) {
        return order.ustoId === currentUstoId && order.paymentStatus === "paid";
    });

    box.innerHTML = "";

    if (paidOrders.length === 0) {
        box.innerHTML = `<p class="empty-text">Ҳоло чек нест</p>`;
        return;
    }

    paidOrders.forEach(function(order) {
        let index = orders.indexOf(order);
        let method = order.paymentMethod === "dushanbeCity" ? "Душанбе Сити" : "Алиф";

        box.innerHTML += `
            <div class="order-card">
                <p><b>Клиент:</b> ${order.name}</p>
                <p><b>Телефон:</b> ${order.phone}</p>
                <p><b>Метод:</b> ${method}</p>
                <p><b>Сумма:</b> ${order.price} сомонӣ</p>
                ${order.checkData ? `<img class="check-big" src="${order.checkData}" alt="check">` : `<p>Чек нест</p>`}
                <button class="main-btn" onclick="openUstoChat(${index})">Чат бо клиент</button>
            </div>
        `;
    });
}

function updateUstoChatUsers() {
    let box = document.getElementById("ustoChatUsers");

    if (!box || currentUstoId === "") return;

    let myOrders = orders.filter(function(order) {
        return order.ustoId === currentUstoId &&
               order.cancelled !== true &&
               order.paymentStatus === "paid";
    });

    box.innerHTML = "";

    if (myOrders.length === 0) {
        box.innerHTML = `<p class="empty-text">Ҳоло чат нест</p>`;
        return;
    }

    myOrders.forEach(function(order) {
        let index = orders.indexOf(order);
        let active = index === currentUstoChatOrderIndex ? "active-chat" : "";
        let count = order.messages ? order.messages.length : 0;

        box.innerHTML += `
            <div class="chat-user ${active}" onclick="openUstoChat(${index})">
                <b>${order.name}</b>
                <p>${order.service} | ${order.time}</p>
                <small>Паёмҳо: ${count}</small>
            </div>
        `;
    });
}

function openUstoChat(index) {
    currentUstoChatOrderIndex = index;
    renderUstoChat();
    updateUstoChatUsers();
}

function renderUstoChat() {
    let order = orders[currentUstoChatOrderIndex];

    if (!order) return;

    document.getElementById("ustoChatTitle").innerText =
        "Чат бо " + order.name + " | " + order.service;

    let box = document.getElementById("ustoChatMessages");
    box.innerHTML = "";

    if (!order.messages || order.messages.length === 0) {
        box.innerHTML = `<p class="empty-text">Ҳоло паём нест.</p>`;
        return;
    }

    order.messages.forEach(function(msg) {
        box.innerHTML += `
            <div class="message ${msg.from}">
                ${msg.text}
                <small>${msg.time}</small>
            </div>
        `;
    });

    box.scrollTop = box.scrollHeight;
}

function sendUstoMessage() {
    let input = document.getElementById("ustoChatInput");
    let text = input.value.trim();

    if (text === "") return;

    let order = orders[currentUstoChatOrderIndex];

    if (!order) {
        notify("Аввал чатро интихоб кунед!");
        return;
    }

    if (!order.messages) order.messages = [];

    order.messages.push({
        from: "usto",
        text: text,
        time: getNowTime()
    });

    saveOrders();

    input.value = "";

    renderUstoChat();
    updateUstoChatUsers();
}

function cancelOrder(index) {
    let ask = confirm("Ин заказ отмена шавад? Рейтинги усто 0.1 паст мешавад.");

    if (!ask) return;

    if (orders[index].cancelled === true) {
        notify("Ин заказ аллакай отмена шудааст.");
        return;
    }

    orders[index].cancelled = true;

    if (orders[index].ratingDecreased !== true) {
        decreaseUstoRating(orders[index].ustoId);
        orders[index].ratingDecreased = true;
    }

    saveOrders();

    updateUstoPanel();
    updateAdminPanel();
    showClientUstos();

    if (selectedUstoId === orders[index].ustoId) {
        showTimes();
    }

    notify("Заказ отмена шуд. Рейтинг 0.1 паст шуд.");
}

function saveWorkTimes() {
    let usto = findUsto(currentUstoId);
    let text = document.getElementById("workTimesInput").value.trim();

    if (text === "") {
        notify("Вақтҳоро нависед!");
        return;
    }

    usto.times = text.split(",").map(function(t) {
        return t.trim();
    }).filter(function(t) {
        return t !== "";
    });

    saveUstos();
    notify("Вақти кор нигоҳ дошта шуд!");
}

function showServiceInputs() {
    let box = document.getElementById("serviceEditBox");
    let usto = findUsto(currentUstoId);

    if (!box || !usto) return;

    box.innerHTML = "";

    usto.services.forEach(function(service, index) {
        box.innerHTML += `
            <div class="edit-service">
                <label>Номи хизмат</label>
                <input type="text" id="serviceName${index}" value="${service.name}">
                <label>Нарх</label>
                <input type="number" id="servicePrice${index}" value="${service.price}">
            </div>
        `;
    });
}

function addService() {
    let usto = findUsto(currentUstoId);

    if (!usto) return;

    usto.services.push({
        name: "Хизмати нав",
        price: 0
    });

    showServiceInputs();
}

function saveServices() {
    let usto = findUsto(currentUstoId);

    if (!usto) return;

    usto.services.forEach(function(service, index) {
        service.name = document.getElementById("serviceName" + index).value.trim();
        service.price = Number(document.getElementById("servicePrice" + index).value);
    });

    saveUstos();
    showClientUstos();

    notify("Нархҳои " + usto.name + " нигоҳ дошта шуданд!");
}

function toggleTheme() {
    document.body.classList.toggle("dark-mode");

    if (document.body.classList.contains("dark-mode")) {
        localStorage.setItem("theme", "dark");
    } else {
        localStorage.setItem("theme", "light");
    }
}