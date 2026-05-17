(function () {
  const input = document.getElementById("password-input");
  const toggleBtn = document.getElementById("toggle-visibility");
  const meterFill = document.getElementById("meter-fill");
  const meter = document.querySelector(".meter");
  const strengthLabel = document.getElementById("strength-summary");
  const generateBtn = document.getElementById("generate-btn");
  const checklist = document.getElementById("checklist");

  const RULES = {
    length:  (v) => v.length >= 8,
    upper:   (v) => /[A-Z]/.test(v),
    lower:   (v) => /[a-z]/.test(v),
    number:  (v) => /[0-9]/.test(v),
    special: (v) => /[^A-Za-z0-9]/.test(v),
  };

  // Sequences that indicate low entropy even when all criteria pass
  const COMMON_SEQUENCES = /123|234|345|456|567|678|789|890|abc|bcd|cde|def|qwerty|asdf|zxcv|password|iloveyou|letmein|welcome|admin|login/i;

  function complexityScore(password) {
    const len = password.length;
    let score = 0;

    // Length bonus
    if (len >= 15) score += 2;
    else if (len >= 11) score += 1;

    // Multiple special characters
    if ((password.match(/[^A-Za-z0-9]/g) || []).length >= 2) score += 1;

    // No common sequences or words
    if (!COMMON_SEQUENCES.test(password)) score += 1;

    // Penalty: any single character appears more than 25% of the password
    const freq = {};
    for (const ch of password) freq[ch] = (freq[ch] || 0) + 1;
    if (Math.max(...Object.values(freq)) > Math.max(2, Math.floor(len / 4))) score -= 1;

    return score;
  }

  function evaluate(password) {
    const checks = {
      length:  RULES.length(password),
      upper:   RULES.upper(password),
      lower:   RULES.lower(password),
      number:  RULES.number(password),
      special: RULES.special(password),
    };
    const met = Object.values(checks).filter(Boolean).length;
    const allMet = met === 5;
    const len = password.length;
    const score = allMet ? complexityScore(password) : 0;

    let level, label, pct;

    if (len === 0) {
      level = "none";  label = "Enter a password"; pct = 0;
    } else if (met <= 2) {
      level = "weak";  label = "Weak";
      pct = met === 0 ? 15 : met === 1 ? 28 : 40;
    } else if (!allMet) {
      // 3 or 4 criteria met
      level = "fair";  label = "Fair";  pct = 55;
    } else if (len < 12 || score < 2) {
      // All 5 met but too short or low complexity
      level = "good";  label = "Good";  pct = 78;
    } else {
      // All 5 met + 12+ chars + high complexity
      level = "strong"; label = "Strong"; pct = 100;
    }

    return { checks, met, level, label, pct };
  }

  function updateUI(password) {
    const { checks, level, label, pct } = evaluate(password);

    strengthLabel.textContent = password.length === 0 ? "Enter a password" : label;
    strengthLabel.dataset.level = level;

    meterFill.style.width = pct + "%";
    if (level === "none") {
      meterFill.removeAttribute("data-level");
      meterFill.style.background = "";
      meterFill.style.boxShadow = "";
    } else {
      meterFill.dataset.level = level;
    }

    if (meter) {
      meter.setAttribute("aria-valuenow", String(Math.round(pct)));
      meter.setAttribute(
        "aria-valuetext",
        password.length === 0 ? "Empty" : `${label}, ${pct}% strength`
      );
    }

    checklist.querySelectorAll("li[data-rule]").forEach((li) => {
      const key = li.getAttribute("data-rule");
      const ok = checks[key];
      li.classList.toggle("met", ok);
    });
  }

  function secureRandomInt(max) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] % max;
  }

  function shuffleString(str) {
    const arr = str.split("");
    for (let i = arr.length - 1; i > 0; i--) {
      const j = secureRandomInt(i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr.join("");
  }

  function generateStrongPassword(length = 18) {
    const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const lower = "abcdefghijkmnopqrstuvwxyz";
    const digits = "23456789";
    const special = "!@#$%^&*-_=+?";

    const parts = [
      upper[secureRandomInt(upper.length)],
      upper[secureRandomInt(upper.length)],
      lower[secureRandomInt(lower.length)],
      lower[secureRandomInt(lower.length)],
      digits[secureRandomInt(digits.length)],
      special[secureRandomInt(special.length)],
    ];

    const all = upper + lower + digits + special;
    while (parts.length < length) {
      parts.push(all[secureRandomInt(all.length)]);
    }

    return shuffleString(parts.join(""));
  }

  input.addEventListener("input", () => updateUI(input.value));

  toggleBtn.addEventListener("click", () => {
    const wasHidden = input.type === "password";
    input.type = wasHidden ? "text" : "password";
    const visible = input.type === "text";
    toggleBtn.setAttribute("aria-pressed", visible ? "true" : "false");
    toggleBtn.setAttribute("aria-label", visible ? "Hide password" : "Show password");
    toggleBtn.querySelector(".icon-eye").classList.toggle("hidden", visible);
    toggleBtn.querySelector(".icon-eye-off").classList.toggle("hidden", !visible);
  });

  generateBtn.addEventListener("click", () => {
    input.value = generateStrongPassword();
    updateUI(input.value);
    input.focus();
    input.select();
  });

  updateUI("");
})();
