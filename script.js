document.addEventListener("DOMContentLoaded", () => {
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const form = $("#builder-form");
  const inputIds = ["url-value","text-value","wifi-name","wifi-password","email-to","email-subject","email-body","phone-value"];
  const error = $("#field-error");
  const qrContainer = $("#qrcode");
  const qrStage = $("#qr-stage");
  const emptyArt = $("#empty-art");
  const outputActions = $("#output-actions");
  const actionMessage = $("#action-message");
  let activeType = "url";
  let encodedContent = "";
  let serial = 1;

  const values = (id) => ($("#" + id)?.value || "").trim();
  const escapeWifi = (s) => s.replace(/([\\;,:"])/g, "\\$1");
  const getPayload = () => {
    switch (activeType) {
      case "url": {
        const value = values("url-value");
        if (!value) throw new Error("Add a website address first.");
        let url;
        try { url = new URL(value.includes("://") ? value : "https://" + value); }
        catch { throw new Error("That website address does not look valid."); }
        if (!["http:", "https:"].includes(url.protocol)) throw new Error("Use a website address beginning with http:// or https://.");
        return url.href;
      }
      case "text": {
        const value = values("text-value");
        if (!value) throw new Error("Write a message before creating the code.");
        return value;
      }
      case "wifi": {
        const ssid = values("wifi-name");
        const security = $("#wifi-security").value;
        const password = values("wifi-password");
        if (!ssid) throw new Error("Enter the Wi-Fi network name.");
        if (security !== "nopass" && !password) throw new Error("Enter the Wi-Fi password, or choose No password.");
        return `WIFI:T:${security};S:${escapeWifi(ssid)};${security === "nopass" ? "" : `P:${escapeWifi(password)};`}H:${$("#wifi-hidden").checked ? "true" : "false"};;`;
      }
      case "email": {
        const address = values("email-to");
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) throw new Error("Enter a valid email address.");
        const params = new URLSearchParams();
        if (values("email-subject")) params.set("subject", values("email-subject"));
        if (values("email-body")) params.set("body", values("email-body"));
        return `mailto:${address}${params.toString() ? "?" + params.toString() : ""}`;
      }
      case "phone": {
        const phone = values("phone-value").replace(/[^\d+*#,;]/g, "");
        if (!phone || phone.replace(/\D/g, "").length < 5) throw new Error("Enter a valid phone number.");
        return `tel:${phone}`;
      }
      default: throw new Error("Choose a content type.");
    }
  };

  function updateCount() {
    const active = $(`[data-panel="${activeType}"]`);
    const text = active?.querySelector("textarea, input:not([type=checkbox])");
    const count = text?.value?.length || 0;
    $("#content-count").textContent = `${count} character${count === 1 ? "" : "s"}`;
  }
  function setType(type) {
    activeType = type;
    $$(".type-tab").forEach(button => {
      const selected = button.dataset.type === type;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-selected", String(selected));
    });
    $$("[data-panel]").forEach(panel => panel.hidden = panel.dataset.panel !== type);
    error.textContent = "";
    updateCount();
  }
  function showError(message) {
    error.textContent = message;
    error.scrollIntoView({behavior:"smooth", block:"nearest"});
  }
  function resetOutput() {
    qrContainer.innerHTML = "";
    qrContainer.classList.remove("visible");
    emptyArt.hidden = false;
    qrStage.classList.remove("is-scanning");
    outputActions.hidden = true;
    $(".preview-paper").classList.remove("is-ready");
    $(".preview-status").classList.remove("ready");
    $("#preview-state").textContent = "NOT GENERATED";
    $("#preview-kind").textContent = "AWAITING INPUT";
    $("#encoded-summary").textContent = "Your finished QR code and its content will be shown here.";
    encodedContent = "";
    actionMessage.textContent = "";
  }
  function generate(event) {
    event?.preventDefault();
    error.textContent = "";
    actionMessage.textContent = "";
    if (typeof window.QRCode === "undefined") {
      showError("The QR library did not load. Check your internet connection and reload the page.");
      return;
    }
    let payload;
    try { payload = getPayload(); }
    catch (e) { showError(e.message); return; }
    const size = Number($("#output-size").value);
    const dark = $("#dark-color").value;
    const light = $("#light-color").value;
    const levels = {L:QRCode.CorrectLevel.L, M:QRCode.CorrectLevel.M, Q:QRCode.CorrectLevel.Q, H:QRCode.CorrectLevel.H};
    qrContainer.innerHTML = "";
    try {
      new QRCode(qrContainer, {text:payload,width:size,height:size,colorDark:dark,colorLight:light,correctLevel:levels[$("#error-level").value]});
      encodedContent = payload;
      emptyArt.hidden = true;
      qrContainer.classList.add("visible");
      qrStage.classList.remove("is-scanning");
      void qrStage.offsetWidth;
      qrStage.classList.add("is-scanning");
      $(".preview-paper").classList.add("is-ready");
      $(".preview-status").classList.add("ready");
      $("#preview-state").textContent = "READY TO SCAN";
      $("#preview-kind").textContent = activeType.toUpperCase() + " QR CODE";
      $("#preview-id").textContent = "NO. " + String(serial++).padStart(3,"0");
      $("#encoded-summary").textContent = payload.length > 150 ? payload.slice(0,147) + "…" : payload;
      outputActions.hidden = false;
      setTimeout(() => qrStage.classList.remove("is-scanning"), 1200);
    } catch (e) {
      resetOutput();
      showError("This content could not be encoded. Try shortening it.");
    }
  }
  function filename() {
    const slug = encodedContent.slice(0,35).normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"") || "qr-code";
    return `fieldwork-${slug}.png`;
  }
  $("#download-button").addEventListener("click", () => {
    if (!encodedContent) return;
    const canvas = qrContainer.querySelector("canvas");
    const img = qrContainer.querySelector("img");
    const data = canvas?.toDataURL("image/png") || img?.src;
    if (!data) { actionMessage.textContent = "Generate the code again before downloading."; return; }
    const link = document.createElement("a");
    link.href = data; link.download = filename(); link.click();
    actionMessage.textContent = "Your PNG download has started.";
  });
  $("#copy-button").addEventListener("click", async () => {
    if (!encodedContent) return;
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(encodedContent);
      else {
        const temp = document.createElement("textarea"); temp.value = encodedContent;
        temp.style.position = "fixed"; temp.style.opacity = "0"; document.body.appendChild(temp);
        temp.select(); const ok = document.execCommand("copy"); temp.remove();
        if (!ok) throw new Error("Copy failed");
      }
      actionMessage.textContent = "Encoded content copied.";
    } catch { actionMessage.textContent = "Clipboard access was blocked by the browser."; }
  });
  $("#print-button").addEventListener("click", () => {
    if (!encodedContent) return;
    const canvas = qrContainer.querySelector("canvas");
    const img = qrContainer.querySelector("img");
    const source = canvas?.toDataURL("image/png") || img?.src;
    if (!source) return;
    const win = window.open("", "_blank", "noopener");
    if (!win) { actionMessage.textContent = "Allow pop-ups to print this code."; return; }
    win.document.write(`<!doctype html><title>Fieldwork QR Code</title><style>body{font-family:Arial,sans-serif;display:grid;place-items:center;min-height:90vh;color:#17231f}main{text-align:center}img{width:320px;height:320px;image-rendering:pixelated}p{font-size:12px;overflow-wrap:anywhere;max-width:420px}</style><main><h2>FIELDWORK / QR OBJECT</h2><img src="${source}" alt="QR code"><p>${encodedContent.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}</p></main><script>window.onload=()=>window.print()<\/script>`);
    win.document.close();
  });
  $("#clear-content").addEventListener("click", () => {
    const panel = $(`[data-panel="${activeType}"]`);
    panel.querySelectorAll("input:not([type=checkbox]),textarea").forEach(el => el.value = "");
    panel.querySelectorAll('input[type="checkbox"]').forEach(el => el.checked = false);
    error.textContent = ""; updateCount(); resetOutput();
  });
  $$(".type-tab").forEach(button => button.addEventListener("click", () => setType(button.dataset.type)));
  form.addEventListener("submit", generate);
  form.addEventListener("input", updateCount);
  ["dark-color","light-color"].forEach(id => $("#" + id).addEventListener("input", () => {
    const hex = $("#" + id).value.toUpperCase();
    $("#" + (id === "dark-color" ? "dark-hex" : "light-hex")).textContent = hex;
    if (encodedContent) generate();
  }));
  ["output-size","error-level"].forEach(id => $("#" + id).addEventListener("change", () => { if (encodedContent) generate(); }));
  inputIds.forEach(id => $("#" + id)?.addEventListener("keydown", e => {
    if (e.key === "Enter" && e.target.tagName !== "TEXTAREA") { e.preventDefault(); generate(); }
  }));
  setType("url");
  updateCount();
});