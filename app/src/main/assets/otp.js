/* After Get OTP: offer Resend and Auto-fetch. This is an offline demo, so no SMS is sent or read;
   auto-fetch asks for permission and then fills a sample code. */
(function () {
  const $ = id => document.getElementById(id);
  const phone = $('loginPhone'), otp = $('loginOtp'), getBtn = $('getOtp'), form = document.querySelector('#login .login-form');
  if (!phone || !otp || !getBtn || !form) return;
  const SAMPLE = '123456', WAIT = 30;
  let timer = 0, typing = 0, signing = 0, allowed = false;

  const row = document.createElement('div');
  row.className = 'otp-options';
  row.innerHTML = '<div class="otp-options-inner"><p class="otp-status" role="status" aria-live="polite"></p><div class="otp-choices">' +
    '<button type="button" class="otp-resend"><img src="otp-resend-btn.webp" alt="" draggable="false"><span>Resend OTP</span></button>' +
    '<button type="button" class="otp-auto" aria-label="Auto-fetch OTP"><img src="otp-auto-btn.webp" alt="" draggable="false"></button></div></div>';
  form.append(row);
  const status = row.querySelector('.otp-status'), resend = row.querySelector('.otp-resend'), auto = row.querySelector('.otp-auto');

  const sheet = document.createElement('div');
  sheet.className = 'otp-permit'; sheet.hidden = true;
  sheet.innerHTML = '<div class="otp-permit-card" role="dialog" aria-modal="true" aria-labelledby="otpPermitTitle"><h2 id="otpPermitTitle">Auto-fetch your OTP?</h2>' +
    '<p>Allow Invest Aaj For Kal to detect the one-time code and fill it in for you.</p>' +
    '<div><button type="button" class="otp-deny">Not now</button><button type="button" class="otp-allow">Allow</button></div></div>';
  document.body.append(sheet);

  function countdown() {
    clearInterval(timer);
    let left = WAIT;
    const label = resend.querySelector('span');
    resend.disabled = true; label.textContent = 'Resend in ' + left + 's';
    timer = setInterval(() => {
      left -= 1;
      if (left <= 0) { clearInterval(timer); resend.disabled = false; label.textContent = 'Resend OTP'; }
      else label.textContent = 'Resend in ' + left + 's';
    }, 1000);
  }
  function reset() {
    clearInterval(timer); clearInterval(typing); clearTimeout(signing);
    row.classList.remove('open', 'busy', 'done'); sheet.hidden = true; getBtn.textContent = 'Get OTP'; getBtn.disabled = false; auto.disabled = false;
  }
  function fetchCode() {
    row.classList.add('busy'); row.classList.remove('done'); auto.disabled = true; clearTimeout(signing);
    status.textContent = 'Waiting for your OTP…';
    otp.blur(); phone.blur();
    clearInterval(typing);
    let i = 0;
    otp.value = '';
    setTimeout(() => {
      if (!row.classList.contains('busy')) return;
      typing = setInterval(() => {
        otp.value = SAMPLE.slice(0, ++i);
        if (i === SAMPLE.length) {
          clearInterval(typing); row.classList.remove('busy'); row.classList.add('done'); auto.disabled = false;
          status.textContent = 'OTP verified. Signing you in…';
          // A short beat so the filled code is seen, then continue exactly as if Sign in was tapped.
          signing = setTimeout(() => { if (otp.value !== SAMPLE) return; if (window.slideSignIn) window.slideSignIn(); else $('loginSubmit').click(); }, 900);
        }
      }, 90);
    }, 1400);
  }

  // Runs before the original Get OTP handler, which only showed a "not connected" notice.
  document.addEventListener('click', e => {
    if (!e.target.closest('#getOtp')) return;
    e.stopPropagation();
    const digits = phone.value.replace(/\D/g, '');
    if (digits.length < 4 || digits.length > 15) { toast('Enter a phone number with 4 to 15 digits.'); return; }
    phone.blur(); otp.blur();
    row.classList.add('open'); row.classList.remove('done', 'busy');
    status.textContent = 'Code sent to your number ending ' + digits.slice(-4) + '.';
    getBtn.textContent = 'Sent'; getBtn.disabled = true;
    countdown();
  }, true);

  resend.addEventListener('click', () => {
    clearInterval(typing); clearTimeout(signing); otp.value = ''; row.classList.remove('done', 'busy'); auto.disabled = false;
    status.textContent = 'A new code is on its way.';
    countdown();
  });
  auto.addEventListener('click', () => {
    if (allowed) { fetchCode(); return; }
    sheet.hidden = false; sheet.querySelector('.otp-allow').focus({ preventScroll: true });
  });
  sheet.querySelector('.otp-allow').addEventListener('click', () => { allowed = true; sheet.hidden = true; fetchCode(); });
  sheet.querySelector('.otp-deny').addEventListener('click', () => { sheet.hidden = true; status.textContent = 'No problem. Type the code above.'; });
  sheet.addEventListener('click', e => { if (e.target === sheet) sheet.hidden = true; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') sheet.hidden = true; });

  phone.addEventListener('input', () => { if (row.classList.contains('open')) { reset(); otp.value = ''; } });
  // Close the keyboard once the code is complete.
  otp.addEventListener('input', () => { if (otp.value.length === 6) otp.blur(); });
  $('loginSubmit').addEventListener('click', () => { clearTimeout(signing); if (phone.value && otp.value) setTimeout(reset, 600); });
})();
