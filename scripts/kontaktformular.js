function initKontaktformular() {
  includeHTML();
  document.querySelector("form")?.addEventListener("focusin", handleLoadTurnstile, { once: true });
}

/*contact form*/

const CONTACT_ENDPOINT = "/api/contact";
const TURNSTILE_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js";
/* Turnstile only accepts the real hostnames; locally the form is sent without a token. */
const IS_LOCAL_DEV = ["localhost", "127.0.0.1"].includes(location.hostname);

const STATUS_MESSAGES = {
  success: "Vielen Dank! Deine Nachricht wurde gesendet.",
  invalid: "Bitte überprüfe deine Eingaben und versuche es erneut.",
  turnstile: "Bitte bestätige zuerst die Sicherheitsprüfung.",
  bot: "Die Sicherheitsprüfung ist fehlgeschlagen. Bitte versuche es erneut.",
  rateLimit: "Zu viele Anfragen. Bitte warte kurz und versuche es später erneut.",
  network: "Keine Verbindung zum Server. Bitte prüfe deine Internetverbindung.",
  server: "Die Nachricht konnte nicht gesendet werden. Bitte versuche es später erneut.",
};

const STATUS_BY_CODE = { 400: "invalid", 403: "bot", 429: "rateLimit", 0: "network" };

/* Turnstile token, kept by the widget callbacks (data-callback attributes in kontaktformular.html). */
let turnstileToken = "";
let isSending = false;
window.onTurnstileSuccess = (token) => { turnstileToken = token; };
window.onTurnstileExpired = () => { turnstileToken = ""; };
window.onTurnstileError = () => { turnstileToken = ""; };

/** The default widget text is clipped in the narrow form column of small phones. */
function applyCompactTurnstile() {
  const widget = document.querySelector(".cf-turnstile");
  if (widget && window.matchMedia("(max-width: 480px)").matches) widget.dataset.size = "compact";
}

/** Loads the Turnstile script on the first interaction with the form. */
function handleLoadTurnstile() {
  if (IS_LOCAL_DEV || document.querySelector(`script[src="${TURNSTILE_SRC}"]`)) return;
  applyCompactTurnstile();
  const script = document.createElement("script");
  script.src = TURNSTILE_SRC;
  script.async = true;
  document.head.appendChild(script);
}

/** Resets the single-use Turnstile token after every attempt. */
function resetTurnstile() {
  turnstileToken = "";
  if (window.turnstile) window.turnstile.reset();
}

function showStatus(message, type) {
  const status = document.getElementById("form-status");
  status.textContent = message;
  status.className = `contact-form__status contact-form__status--${type}`;
}

function setSending(form, sending) {
  isSending = sending;
  const button = form.querySelector("button[type='submit']");
  button.disabled = sending;
  button.textContent = sending ? "Wird gesendet…" : "Senden";
}

/** Collects the form fields for the Worker; the honeypot travels along for the server check. */
function buildPayload(form) {
  const field = (name) => form.elements[name].value;
  return {
    prename: field("prename"),
    name: field("name"),
    email: field("email"),
    message: field("message"),
    website: field("website"),
    datasecurity: form.elements.datasecurity.checked,
    "cf-turnstile-response": turnstileToken,
  };
}

/** Posts the payload; resolves to { ok, status } and never throws (status 0 = network error). */
async function postContact(payload) {
  try {
    const response = await fetch(CONTACT_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return { ok: response.ok, status: response.status };
  } catch {
    return { ok: false, status: 0 };
  }
}

function getErrorMessage(status) {
  return STATUS_MESSAGES[STATUS_BY_CODE[status] ?? "server"];
}

/** Resets the form only after a successful send; on errors the entered data stays. */
function handleResult(form, result) {
  if (result.ok) {
    form.reset();
    showStatus(STATUS_MESSAGES.success, "success");
  } else {
    showStatus(getErrorMessage(result.status), "error");
  }
  resetTurnstile();
}

async function handleSendMail(event) {
  event.preventDefault();
  if (isSending) return;
  const form = event.target;
  if (!IS_LOCAL_DEV && !turnstileToken) return showStatus(STATUS_MESSAGES.turnstile, "error");
  setSending(form, true);
  const result = await postContact(buildPayload(form));
  setSending(form, false);
  handleResult(form, result);
}
