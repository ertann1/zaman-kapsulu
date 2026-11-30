import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://hxrjibaaueznhzkqxlee.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh4cmppYmFhdWV6bmh6a3F4bGVlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYwMzc3NzYsImV4cCI6MjExMTYxMzc3Nn0.EEP2B5yUmq-Z4281R4gZbFWip2UG3effUJ1JULJblVM";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const authSection = document.getElementById("auth-section");
const authForm = document.getElementById("auth-form");
const authEmailInput = document.getElementById("auth-email");
const authPasswordInput = document.getElementById("auth-password");
const signupBtn = document.getElementById("signup-btn");
const authStatus = document.getElementById("auth-status");

const appContent = document.getElementById("app-content");
const userInfo = document.getElementById("user-info");
const logoutBtn = document.getElementById("logout-btn");

const form = document.getElementById("capsule-form");
const channelSelect = document.getElementById("channel");
const deliveryDateInput = document.getElementById("delivery-date");

const digitalTargetGroup = document.getElementById("digital-target-group");
const digitalTargetLabel = document.getElementById("digital-target-label");
const digitalTargetInput = document.getElementById("digital-target");

const physicalAddressGroup = document.getElementById("physical-address-group");
const shippingAddressInput = document.getElementById("shipping-address");
const paperStyleSelect = document.getElementById("paper-style");
const qrNoteInput = document.getElementById("qr-note");

const senderNameInput = document.getElementById("sender-name");
const messageInput = document.getElementById("message");
const capsuleList = document.getElementById("capsule-list");

let currentUser = null;

function getLocalTodayStr() {
  const nowLocal = new Date();
  return `${nowLocal.getFullYear()}-${String(nowLocal.getMonth() + 1).padStart(2, "0")}-${String(nowLocal.getDate()).padStart(2, "0")}`;
}

deliveryDateInput.setAttribute("min", getLocalTodayStr());

function updateChannelFields() {
  const channel = channelSelect.value;

  if (channel === "physical") {
    digitalTargetGroup.classList.add("hidden");
    digitalTargetInput.required = false;

    physicalAddressGroup.classList.remove("hidden");
    shippingAddressInput.required = true;
  } else {
    digitalTargetGroup.classList.remove("hidden");
    digitalTargetInput.required = true;

    physicalAddressGroup.classList.add("hidden");
    shippingAddressInput.required = false;

    if (channel === "email") {
      digitalTargetLabel.textContent = "Alıcı E-posta Adresi";
      digitalTargetInput.type = "email";
      digitalTargetInput.placeholder = "ornek@mail.com";
    } else if (channel === "sms") {
      digitalTargetLabel.textContent = "Alıcı Telefon Numarası (SMS)";
      digitalTargetInput.type = "tel";
      digitalTargetInput.placeholder = "05XX XXX XX XX";
    } else if (channel === "call") {
      digitalTargetLabel.textContent = "Aranacak Telefon Numarası";
      digitalTargetInput.type = "tel";
      digitalTargetInput.placeholder = "05XX XXX XX XX";
    }
  }
}

function getChannelText(channel) {
  const map = {
    email: "E-posta",
    sms: "SMS",
    call: "Sesli Arama",
    physical: "Fiziksel Mektup"
  };
  return map[channel] || channel;
}

function getCapsuleStatusBadge(capsule) {
  if (capsule.is_sent) {
    return '<span class="badge badge-sent">Gönderildi</span>';
  }
  return '<span class="badge badge-pending">Beklemede</span>';
}

function isCapsuleUnlocked(deliveryDateStr) {
  if (!deliveryDateStr) return true;
  const now = new Date();
  const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const parts = deliveryDateStr.split("-").map(Number);
  if (parts.length !== 3) return true;
  const deliveryLocal = new Date(parts[0], parts[1] - 1, parts[2]);

  return todayLocal >= deliveryLocal;
}

function getRemainingDaysText(deliveryDateStr) {
  const now = new Date();
  const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const parts = deliveryDateStr.split("-").map(Number);
  const deliveryLocal = new Date(parts[0], parts[1] - 1, parts[2]);

  const diffMs = deliveryLocal - todayLocal;
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return "Teslim zamanı geldi";
  if (diffDays === 1) return "Açılmasına 1 gün kaldı";
  return `Açılmasına ${diffDays} gün kaldı`;
}

async function renderCapsules() {
  if (!currentUser) {
    capsuleList.innerHTML = '<p class="muted">Kapsülleri görmek için giriş yapın.</p>';
    return;
  }

  capsuleList.innerHTML = '<p class="muted">Kapsüller yükleniyor...</p>';

  const { data, error } = await supabase
    .from("capsules")
    .select("*")
    .order("id", { ascending: false });

  if (error) {
    capsuleList.innerHTML = `<p class="muted">Veriler alınamadı: ${error.message}</p>`;
    return;
  }

  if (!data || data.length === 0) {
    capsuleList.innerHTML = '<p class="muted">Henüz mühürlenmiş bir mektup yok.</p>';
    return;
  }

  capsuleList.innerHTML = data
    .map((item) => {
      const unlocked = isCapsuleUnlocked(item.delivery_date);
      const targetInfo =
        item.channel === "physical"
          ? `Adres: ${item.shipping_address} (${item.paper_style})`
          : `Hedef: ${item.digital_target}`;

      const bodyHtml = unlocked
        ? `<p class="capsule-preview mt-12">${item.message}</p>`
        : `<p class="capsule-preview mt-12 muted">🔒 Bu kapsül kilitli. (${getRemainingDaysText(item.delivery_date)})</p>`;

      return `
        <article class="capsule-item">
          <div class="capsule-meta">
            <span>${item.sender_name} → ${getChannelText(item.channel)}</span>
            <span>${getCapsuleStatusBadge(item)} Teslim: ${item.delivery_date}</span>
          </div>
          <div class="muted">${targetInfo}</div>
          ${bodyHtml}
        </article>
      `;
    })
    .join("");
}

authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = authEmailInput.value.trim();
  const password = authPasswordInput.value;

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    authStatus.textContent = `Giriş hatası: ${error.message}`;
  } else {
    authStatus.textContent = "Giriş başarılı.";
  }
});

signupBtn.addEventListener("click", async () => {
  const email = authEmailInput.value.trim();
  const password = authPasswordInput.value;

  if (!email || password.length < 6) {
    authStatus.textContent = "Kayıt için geçerli bir e-posta ve en az 6 karakter şifre girin.";
    return;
  }

  const { error } = await supabase.auth.signUp({ email, password });
  if (error) {
    authStatus.textContent = `Kayıt hatası: ${error.message}`;
  } else {
    authStatus.textContent = "Kayıt tamamlandı! E-posta onayı açıksa gelen kutunu kontrol et, kapalıysa doğrudan giriş yapabilirsin.";
  }
});

logoutBtn.addEventListener("click", async () => {
  await supabase.auth.signOut();
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  if (!currentUser) {
    alert("Mektup mühürlemek için önce giriş yapmalısın.");
    return;
  }

  const channel = channelSelect.value;
  const payload = {
    user_id: currentUser.id,
    sender_name: senderNameInput.value.trim(),
    delivery_date: deliveryDateInput.value,
    channel,
    digital_target: channel !== "physical" ? digitalTargetInput.value.trim() : null,
    shipping_address: channel === "physical" ? shippingAddressInput.value.trim() : null,
    paper_style: channel === "physical" ? paperStyleSelect.value : null,
    qr_note: channel === "physical" ? qrNoteInput.value.trim() : null,
    message: messageInput.value.trim()
  };

  const { error } = await supabase.from("capsules").insert([payload]);

  if (error) {
    alert("Kayıt sırasında hata oluştu: " + error.message);
    return;
  }

  form.reset();
  deliveryDateInput.setAttribute("min", getLocalTodayStr());
  updateChannelFields();
  await renderCapsules();
  alert("Mektubunuz veritabanına mühürlendi!");
});

channelSelect.addEventListener("change", updateChannelFields);

supabase.auth.onAuthStateChange(async (_event, session) => {
  currentUser = session?.user ?? null;

  if (currentUser) {
    authSection.classList.add("hidden");
    appContent.classList.remove("hidden");
    userInfo.textContent = `Hesap: ${currentUser.email}`;
    await renderCapsules();
  } else {
    authSection.classList.remove("hidden");
    appContent.classList.add("hidden");
    capsuleList.innerHTML = '<p class="muted">Kapsülleri görmek için giriş yapın.</p>';
  }
});

updateChannelFields();