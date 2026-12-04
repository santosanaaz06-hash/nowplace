const API_BASE_URL = "https://nowplace.onrender.com";

const el = {
  views: document.querySelectorAll(".view"),
  navCreate: document.getElementById("navCreate"),
  navFeed: document.getElementById("navFeed"),
  userName: document.getElementById("userName"),
  userMoment: document.getElementById("userMoment"),
  camera: document.getElementById("camera"),
  cameraPlaceholder: document.getElementById("cameraPlaceholder"),
  previewContainer: document.getElementById("previewContainer"),
  imgEnvironment: document.getElementById("imgEnvironment"),
  imgSelfie: document.getElementById("imgSelfie"),
  cameraControls: document.getElementById("cameraControls"),
  actionControls: document.getElementById("actionControls"),
  btnStartCam: document.getElementById("btnStartCam"),
  btnCaptureEnv: document.getElementById("btnCaptureEnv"),
  btnCaptureSelfie: document.getElementById("btnCaptureSelfie"),
  btnPublish: document.getElementById("btnPublish"),
  btnRestart: document.getElementById("btnRestart"),
  createStatus: document.getElementById("createStatus"),
  btnSearch: document.getElementById("btnSearch"),
  searchRadius: document.getElementById("searchRadius"),
  feedStatus: document.getElementById("feedStatus"),
  feedContainer: document.getElementById("feedContainer"),
  modalError: document.getElementById("modalError"),
  modalErrorText: document.getElementById("modalErrorText"),
  btnCloseModal: document.getElementById("btnCloseModal")
};

const state = { stream: null, envPhoto: null, selfiePhoto: null };

const savedUser = localStorage.getItem("nowplace_usuario") || "";
el.userName.value = savedUser;

function showError(message) {
  el.modalErrorText.textContent = message;
  el.modalError.classList.remove("hidden");
}
el.btnCloseModal.addEventListener("click", () => el.modalError.classList.add("hidden"));

function switchView(viewId) {
  el.views.forEach(view => view.classList.toggle("active", view.id === viewId));
  el.navCreate.classList.toggle("active", viewId === "view-create");
  el.navFeed.classList.toggle("active", viewId === "view-feed");
}

async function readJsonResponse(response) {
  let data = {};
  try { data = await response.json(); } catch (_) {}
  if (!response.ok) {
    throw new Error(data.erro || data.mensagem || `Erro na requisição (${response.status}).`);
  }
  return data;
}

async function verificarAPI() {
  try {
    const response = await fetch(API_BASE_URL);
    const data = await readJsonResponse(response);
    console.log("GET /:", data.mensagem || data);
  } catch (error) {
    console.warn("A API ainda não respondeu:", error.message);
  }
}

function getLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Seu navegador não oferece suporte à localização."));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true, timeout: 15000, maximumAge: 0
    });
  });
}

function getUser() {
  const user = el.userName.value.trim() || localStorage.getItem("nowplace_usuario") || "";
  if (!user) throw new Error("Digite seu nome antes de continuar.");
  return user;
}

el.navCreate.addEventListener("click", () => switchView("view-create"));
el.navFeed.addEventListener("click", async () => {
  try {
    const usuario = getUser();
    switchView("view-feed");
    await loadFeed(usuario);
  } catch (error) {
    showError(error.message);
    switchView("view-create");
  }
});

async function startCamera() {
  try {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("A câmera não está disponível. Abra pelo Live Server ou HTTPS.");
    }
    state.stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user" }, audio: false
    });
    el.camera.srcObject = state.stream;
    await el.camera.play();
    el.camera.classList.add("active");
    el.cameraPlaceholder.classList.add("hidden");
    el.btnStartCam.classList.add("hidden");
    el.btnCaptureEnv.classList.remove("hidden");
    el.createStatus.textContent = "Enquadre o ambiente e tire a primeira foto.";
    el.createStatus.className = "status";
  } catch (error) {
    showError(error.message || "Não foi possível acessar a câmera. Verifique as permissões.");
  }
}

function captureFrame() {
  if (!el.camera.videoWidth || !el.camera.videoHeight) {
    throw new Error("A câmera ainda não está pronta. Tente novamente.");
  }
  const canvas = document.createElement("canvas");
  const width = 800;
  canvas.width = width;
  canvas.height = Math.round(el.camera.videoHeight * (width / el.camera.videoWidth));
  canvas.getContext("2d").drawImage(el.camera, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.65);
}

el.btnStartCam.addEventListener("click", startCamera);

el.btnCaptureEnv.addEventListener("click", () => {
  try {
    state.envPhoto = captureFrame();
    el.imgEnvironment.src = state.envPhoto;
    el.btnCaptureEnv.classList.add("hidden");
    el.btnCaptureSelfie.classList.remove("hidden");
    el.createStatus.textContent = "Agora tire uma selfie. Se necessário, vire o celular para você.";
  } catch (error) {
    showError(error.message);
  }
});

el.btnCaptureSelfie.addEventListener("click", () => {
  try {
    state.selfiePhoto = captureFrame();
    el.imgSelfie.src = state.selfiePhoto;
    stopCamera();
    el.cameraControls.classList.add("hidden");
    el.actionControls.classList.remove("hidden");
    el.previewContainer.classList.remove("hidden");
    el.createStatus.textContent = "Fotos capturadas! Pronto para publicar.";
  } catch (error) {
    showError(error.message);
  }
});

function stopCamera() {
  if (state.stream) {
    state.stream.getTracks().forEach(track => track.stop());
    state.stream = null;
  }
  el.camera.srcObject = null;
  el.camera.classList.remove("active");
  el.cameraPlaceholder.classList.remove("hidden");
}

el.btnRestart.addEventListener("click", () => {
  stopCamera();
  state.envPhoto = null;
  state.selfiePhoto = null;
  el.imgEnvironment.src = "";
  el.imgSelfie.src = "";
  el.previewContainer.classList.add("hidden");
  el.actionControls.classList.add("hidden");
  el.cameraControls.classList.remove("hidden");
  el.btnStartCam.classList.remove("hidden");
  el.btnCaptureEnv.classList.add("hidden");
  el.btnCaptureSelfie.classList.add("hidden");
  el.createStatus.textContent = "";
  el.createStatus.className = "status";
});

el.btnPublish.addEventListener("click", async () => {
  const usuario = el.userName.value.trim();
  const legenda = el.userMoment.value.trim();

  if (!usuario) return showError("Digite seu nome antes de publicar.");
  if (!state.envPhoto || !state.selfiePhoto) return showError("Capture a foto do ambiente e a selfie.");

  el.btnPublish.disabled = true;
  el.createStatus.textContent = "Obtendo localização...";

  try {
    const position = await getLocation();
    const payload = {
      usuario,
      fotoAmbiente: state.envPhoto,
      fotoSelfie: state.selfiePhoto,
      lat: position.coords.latitude,
      lng: position.coords.longitude,
      legenda
    };

    el.createStatus.textContent = "Enviando publicação...";
    // POST /api/posts — cria uma publicação Now.
    const response = await fetch(`${API_BASE_URL}/api/posts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const postCriado = await readJsonResponse(response);

    localStorage.setItem("nowplace_usuario", usuario);
    el.createStatus.textContent = "Now publicado com sucesso!";
    el.createStatus.className = "status success";
    console.log("POST /api/posts:", postCriado);

    setTimeout(async () => {
      el.btnRestart.click();
      el.userMoment.value = "";
      switchView("view-feed");
      await loadFeed(usuario);
    }, 1200);
  } catch (error) {
    console.error("Erro ao publicar:", error);
    if (error.code === 1) {
      showError("Permita o acesso à localização para publicar seu Now.");
    } else {
      showError(error.message || "Não foi possível publicar. Tente novamente.");
    }
    el.createStatus.textContent = "Falha na publicação.";
    el.createStatus.className = "status error";
  } finally {
    el.btnPublish.disabled = false;
  }
});

// GET /api/posts/status/:usuario — verifica a regra das últimas 24 horas.
async function verificarStatusUsuario(usuario) {
  const url = `${API_BASE_URL}/api/posts/status/${encodeURIComponent(usuario)}`;
  const response = await fetch(url);
  return readJsonResponse(response);
}

// GET /api/posts?usuario=...&lat=...&lng=...&raioKm=...
async function buscarPostsProximos(usuario, lat, lng, raioKm) {
  const params = new URLSearchParams({
    usuario,
    lat: String(lat),
    lng: String(lng),
    raioKm: String(raioKm)
  });
  const response = await fetch(`${API_BASE_URL}/api/posts?${params.toString()}`);

  if (response.status === 403) {
    const data = await response.json();
    const error = new Error(data.mensagem || "Poste um Now nas últimas 24h para ver os posts próximos.");
    error.status = 403;
    throw error;
  }
  return readJsonResponse(response);
}

function calcularDistancia(lat1, lng1, lat2, lng2) {
  const earthRadius = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) ** 2;
  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function loadFeed(usuario) {
  el.feedContainer.innerHTML = "";
  el.feedStatus.textContent = "Verificando se você está liberado...";

  try {
    // A rota de status informa se o usuário publicou nas últimas 24 horas.
    const status = await verificarStatusUsuario(usuario);
    if (!status.liberado) {
      el.feedStatus.textContent = "Acesso bloqueado: publique um Now nas últimas 24 horas para ver publicações próximas.";
      return;
    }

    el.feedStatus.textContent = "Buscando sua localização...";
    const position = await getLocation();
    const { latitude, longitude } = position.coords;
    const raioKm = Math.max(1, Number(el.searchRadius.value) || 5);

    el.feedStatus.textContent = "Buscando Nows próximos...";
    const posts = await buscarPostsProximos(usuario, latitude, longitude, raioKm);

    if (!Array.isArray(posts) || posts.length === 0) {
      el.feedStatus.textContent = "Nenhum Now encontrado neste raio nas últimas 24 horas.";
      return;
    }

    el.feedStatus.textContent = "";
    posts.forEach(post => renderNowCard(post, latitude, longitude));
  } catch (error) {
    console.error("Erro ao carregar feed:", error);
    el.feedStatus.textContent = error.message;
    if (error.status !== 403 && error.code === 1) {
      showError("Permita o acesso à localização para buscar publicações próximas.");
    } else if (error.status !== 403) {
      showError(error.message || "Não foi possível carregar as publicações.");
    }
  }
}

function renderNowCard(post, userLat, userLng) {
  const card = document.createElement("article");
  card.className = "now-card";

  const images = document.createElement("div");
  images.className = "now-images";

  const environment = document.createElement("img");
  environment.className = "now-img main";
  environment.src = post.fotoAmbiente || "";
  environment.alt = "Foto do ambiente";

  const selfie = document.createElement("img");
  selfie.className = "now-img secondary";
  selfie.src = post.fotoSelfie || "";
  selfie.alt = "Selfie do usuário";

  images.append(environment, selfie);

  const info = document.createElement("div");
  info.className = "now-info";

  const user = document.createElement("div");
  user.className = "now-user";
  user.textContent = post.usuario || "Usuário";

  const caption = document.createElement("p");
  caption.className = "now-moment";
  caption.textContent = post.legenda || "";

  const meta = document.createElement("div");
  meta.className = "now-meta";

  const address = document.createElement("span");
  address.textContent = `📍 ${post.endereco || "Endereço não disponível"}`;

  const distance = document.createElement("span");
  const km = calcularDistancia(userLat, userLng, Number(post.lat), Number(post.lng));
  distance.textContent = `📏 ${Number.isFinite(km) ? km.toFixed(2) + " km" : "Distância indisponível"}`;

  const created = document.createElement("span");
  const date = new Date(post.criadoEm);
  created.textContent = `🕒 ${Number.isNaN(date.getTime()) ? "Data indisponível" : date.toLocaleString("pt-BR")}`;

  meta.append(address, distance, created);
  info.append(user, caption, meta);
  card.append(images, info);
  el.feedContainer.appendChild(card);
}

el.btnSearch.addEventListener("click", async () => {
  try {
    await loadFeed(getUser());
  } catch (error) {
    showError(error.message);
  }
});

verificarAPI();
