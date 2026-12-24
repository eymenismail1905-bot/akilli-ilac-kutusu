
"use strict";

// ==========================================
// MEDIBOX - AKILLI İLAÇ KUTUSU
// SUPABASE + AUTH + ESP32
// ==========================================

// SUPABASE AYARLARI
const SUPABASE_URL =
    "https://hnuyxmpylllxsjklmbor.supabase.co";

const SUPABASE_KEY =
    "sb_publishable_tNRAGVFtsFmIX0lbM4QNMQ_EgW0zHJ6";

// SUPABASE BAĞLANTISI
const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// ==========================================
// HTML ELEMENTLERİ
// ==========================================

const authScreen = document.getElementById("authScreen");
const dashboard = document.getElementById("dashboard");

const authForm = document.getElementById("authForm");
const authEmail = document.getElementById("authEmail");
const authPassword = document.getElementById("authPassword");
const authSubmit = document.getElementById("authSubmit");
const toggleAuth = document.getElementById("toggleAuth");
const authTitle = document.getElementById("authTitle");
const authMessage = document.getElementById("authMessage");

const logoutBtn = document.getElementById("logoutBtn");
const loggedUser = document.getElementById("loggedUser");

const morningBtn = document.getElementById("morningBtn");
const eveningBtn = document.getElementById("eveningBtn");
const saveScheduleBtn = document.getElementById("saveSchedule");

const morningTime = document.getElementById("morningTime");
const eveningTime = document.getElementById("eveningTime");

const message = document.getElementById("message");
const deviceStatus = document.getElementById("deviceStatus");
const servoStatus = document.getElementById("servoStatus");
const lastAction = document.getElementById("lastAction");
const connection = document.getElementById("connection");
const sensorStatus = document.getElementById("sensorStatus");

// ==========================================
// SİSTEM DEĞİŞKENLERİ
// ==========================================

let currentUser = null;
let isRegisterMode = false;
let isSending = false;
let isLoading = false;
let refreshTimer = null;

// ==========================================
// EKRAN YÖNETİMİ
// ==========================================

function showLogin() {
    authScreen.hidden = false;
    dashboard.hidden = true;

    currentUser = null;

    morningBtn.disabled = true;
    eveningBtn.disabled = true;

    if (refreshTimer) {
        clearInterval(refreshTimer);
        refreshTimer = null;
    }
}

function showDashboard(user) {
    currentUser = user;

    authScreen.hidden = true;
    dashboard.hidden = false;

    loggedUser.textContent = user.email || "";

    startMonitoring();
}

// ==========================================
// GİRİŞ VE KAYIT MODU
// ==========================================

toggleAuth.addEventListener("click", () => {

    isRegisterMode = !isRegisterMode;

    authTitle.textContent = isRegisterMode
        ? "Yeni Hesap Oluştur"
        : "Hoş Geldiniz";

    authSubmit.textContent = isRegisterMode
        ? "Kayıt Ol"
        : "Giriş Yap";

    toggleAuth.textContent = isRegisterMode
        ? "Giriş ekranına dön"
        : "Yeni hesap oluştur";

    authMessage.textContent = "";
});

// ==========================================
// KULLANICI GİRİŞ / KAYIT
// ==========================================

authForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    if (isLoading) return;

    const email = authEmail.value.trim();
    const password = authPassword.value;

    if (!email || password.length < 8) {
        authMessage.textContent =
            "Geçerli e-posta ve en az 8 karakterli şifre gir.";
        return;
    }

    isLoading = true;
    authSubmit.disabled = true;

    authMessage.textContent =
        "İşlem gerçekleştiriliyor...";

    try {

        let result;

        if (isRegisterMode) {

            result = await db.auth.signUp({
                email,
                password
            });

            if (result.error) throw result.error;

            if (!result.data.session) {

                authMessage.textContent =
                    "Kayıt başarılı! E-posta adresine gönderilen doğrulama bağlantısını onayla.";

            } else {

                authMessage.textContent =
                    "Hesap oluşturuldu.";

            }

        } else {

            result = await db.auth.signInWithPassword({
                email,
                password
            });

            if (result.error) throw result.error;

            authMessage.textContent =
                "Giriş başarılı!";

        }

    } catch (error) {

        console.error("Kimlik doğrulama:", error);

        authMessage.textContent =
            "Hata: " + error.message;

    } finally {

        isLoading = false;
        authSubmit.disabled = false;

    }

});

// ==========================================
// ÇIKIŞ
// ==========================================

logoutBtn.addEventListener("click", async () => {

    const { error } = await db.auth.signOut();

    if (error) {
        message.textContent = error.message;
        return;
    }

    showLogin();

});

// ==========================================
// SUPABASE AUTH OTURUM TAKİBİ
// ==========================================

db.auth.onAuthStateChange((event, session) => {

    if (session?.user) {

        showDashboard(session.user);

    } else {

        showLogin();

    }

});

// ==========================================
// CİHAZ DURUMU
// device_status:
// id, is_online, servo_position, last_seen
// ==========================================

async function readDeviceStatus() {

    const { data, error } = await db
        .from("device_status")
        .select("id,is_online,servo_position,last_seen")
        .eq("id", 1)
        .maybeSingle();

    if (error) throw error;

    if (!data) {

        deviceStatus.textContent = "Kayıt bulunamadı";
        servoStatus.textContent = "Bilinmiyor";

        return;

    }

    deviceStatus.textContent = data.is_online
        ? "Çevrimiçi"
        : "Çevrimdışı";

    connection.innerHTML = data.is_online
        ? '<span class="dot" style="background:#32d49a"></span> ESP32 çevrimiçi'
        : '<span class="dot"></span> ESP32 çevrimdışı';

    const positions = {
        left: "Sol",
        center: "Merkez",
        right: "Sağ"
    };

    servoStatus.textContent =
        positions[data.servo_position] ||
        data.servo_position ||
        "Bilinmiyor";

}

// ==========================================
// SENSÖR DURUMU
// sensor_logs:
// id, detected, created_at
// ==========================================

async function readSensorStatus() {

    const { data, error } = await db
        .from("sensor_logs")
        .select("detected,created_at")
        .order("created_at", { ascending: false })
        .limit(1);

    if (error) throw error;

    if (!data || data.length === 0) {

        sensorStatus.textContent = "Henüz veri yok";
        return;

    }

    const latest = data[0];

    sensorStatus.textContent = latest.detected
        ? "Nesne algılandı"
        : "Nesne algılanmadı";

}

// ==========================================
// SON SERVO İŞLEMİ
// ==========================================

async function readLastCommand() {

    const { data, error } = await db
        .from("servo_commands")
        .select("command,status,created_at")
        .order("created_at", { ascending: false })
        .limit(1);

    if (error) throw error;

    if (!data || data.length === 0) return;

    const item = data[0];

    const names = {
        morning: "Sabah",
        evening: "Akşam"
    };

    lastAction.textContent =
        (names[item.command] || item.command) +
        " - " + item.status;

}

// ==========================================
// SERVO KOMUTU GÖNDER
// ==========================================

async function sendServoCommand(type) {

    if (!currentUser || isSending) return;

    if (!["morning", "evening"].includes(type)) return;

    isSending = true;

    morningBtn.disabled = true;
    eveningBtn.disabled = true;

    message.textContent = "Komut gönderiliyor...";

    try {

        const { data, error } = await db
            .from("servo_commands")
            .insert({
                command: type
            })
            .select("id,command,status")
            .single();

        if (error) throw error;

        message.textContent =
            "Komut kuyruğa eklendi. ESP32'nin işlemesi bekleniyor.";

        lastAction.textContent =
            (type === "morning" ? "Sabah" : "Akşam") +
            " - " + data.status;

    } catch (error) {

        console.error("Servo komut hatası:", error);

        message.textContent =
            "Komut hatası: " + error.message;

    } finally {

        isSending = false;

        morningBtn.disabled = false;
        eveningBtn.disabled = false;

    }

}

morningBtn.addEventListener("click", () => {
    sendServoCommand("morning");
});

eveningBtn.addEventListener("click", () => {
    sendServoCommand("evening");
});

// ==========================================
// İLAÇ SAATLERİNİ OKU
// medication_schedule:
// id, morning_time, evening_time, enabled
// ==========================================

async function readSchedule() {

    const { data, error } = await db
        .from("medication_schedule")
        .select("id,morning_time,evening_time,enabled")
        .order("id", { ascending: false })
        .limit(1);

    if (error) throw error;

    if (!data || data.length === 0) return;

    const schedule = data[0];

    morningTime.value =
        String(schedule.morning_time).slice(0, 5);

    eveningTime.value =
        String(schedule.evening_time).slice(0, 5);

}

// ==========================================
// İLAÇ SAATLERİNİ KAYDET
// ==========================================

async function saveSchedule() {

    if (!currentUser) return;

    const morning = morningTime.value;
    const evening = eveningTime.value;

    if (!morning || !evening) {

        message.textContent =
            "İki ilaç saatini de seç.";

        return;

    }

    saveScheduleBtn.disabled = true;

    message.textContent = "Saatler kaydediliyor...";

    try {

        const { data, error } = await db
            .from("medication_schedule")
            .select("id")
            .order("id", { ascending: false })
            .limit(1);

        if (error) throw error;

        const values = {
            morning_time: morning,
            evening_time: evening,
            enabled: true
        };

        if (data && data.length > 0) {

            const { error: updateError } = await db
                .from("medication_schedule")
                .update(values)
                .eq("id", data[0].id);

            if (updateError) throw updateError;

        } else {

            const { error: insertError } = await db
                .from("medication_schedule")
                .insert(values);

            if (insertError) throw insertError;

        }

        message.textContent =
            "İlaç saatleri veritabanına kaydedildi.";

    } catch (error) {

        console.error("Saat kaydetme hatası:", error);

        message.textContent =
            "Saat kaydedilemedi: " + error.message;

    } finally {

        saveScheduleBtn.disabled = false;

    }

}

saveScheduleBtn.addEventListener("click", saveSchedule);

// ==========================================
// SİSTEMİ YENİLE
// ==========================================

async function refreshSystem() {

    if (!currentUser) return;

    try {

        await Promise.all([
            readDeviceStatus(),
            readSensorStatus(),
            readLastCommand()
        ]);

    } catch (error) {

        console.error("Sistem güncelleme hatası:", error);

        message.textContent =
            "Veriler okunamadı. RLS izinlerini kontrol et.";

    }

}

// ==========================================
// CANLI TAKİP
// ==========================================

function startMonitoring() {

    if (refreshTimer) {
        clearInterval(refreshTimer);
    }

    refreshSystem();
    readSchedule().catch(error => {
        console.error("Saat okuma hatası:", error);
    });

    refreshTimer = setInterval(() => {
        refreshSystem();
    }, 5000);

}

// ==========================================
// BAŞLANGIÇ
// ==========================================

showLogin();

console.log("MEDIBOX uygulaması başlatıldı.");
