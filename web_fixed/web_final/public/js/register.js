// register.js - handles register form and displays WAF block with full AI explanation

function escHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showWafBlock(messageBox, data) {
  var conf = data.confidence ? (data.confidence * 100).toFixed(1) + '%' : 'N/A';
  messageBox.innerHTML =
    '<div style="background:#1a0a0a;border:2px solid #e53e3e;border-radius:8px;padding:16px 18px;color:#fc8181;font-family:sans-serif;margin-top:8px">' +
      '<div style="font-size:1.1rem;font-weight:700;margin-bottom:10px">&#x1F6A8; Request Blocked by AI Firewall</div>' +
      '<div style="margin-bottom:5px"><b>Attack Type:</b> ' + escHtml(data.attack_type || 'Unknown') + '</div>' +
      '<div style="margin-bottom:5px"><b>Confidence:</b> ' + conf + '</div>' +
      '<div style="margin-top:10px;padding:10px 12px;background:#2d1515;border-radius:6px;font-size:0.9rem;line-height:1.6;color:#fca5a5">' +
        '<b>AI Explanation:</b><br>' + escHtml(data.explanation || '') +
      '</div>' +
    '</div>';
}

document.addEventListener('DOMContentLoaded', function() {
  var registerForm = document.getElementById('registerForm');
  var messageBox   = document.getElementById('messageBox');
  if (!registerForm || !messageBox) return;

  registerForm.addEventListener('submit', async function(event) {
    event.preventDefault();
    var username = (document.getElementById('username')?.value || '').trim();
    var email    = (document.getElementById('email')?.value    || '').trim();
    var password = document.getElementById('password')?.value || '';

    if (!username || !email || !password) {
      messageBox.style.color = 'red';
      messageBox.textContent = 'All fields are required.';
      return;
    }

    messageBox.textContent = 'Registering...';
    messageBox.style.color = '#555';

    try {
      var response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username, email: email, password: password })
      });
      var data = await response.json();

      if (data.blocked === true) {
        showWafBlock(messageBox, data);
        return;
      }
      if (!response.ok) {
        messageBox.style.color = 'red';
        messageBox.textContent = data.error || 'Registration failed.';
        return;
      }

      messageBox.style.color = 'green';
      messageBox.textContent = data.message || 'Registration successful!';
      setTimeout(function() { window.location.href = './login.html'; }, 1000);
    } catch (err) {
      messageBox.style.color = 'red';
      messageBox.textContent = 'Unable to register at this time.';
    }
  });
});
