// search.js — handles search form, calls /api/search, displays WAF block explanations

function escHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showWafBlock(messageBox, data) {
  const conf = data.confidence ? (data.confidence * 100).toFixed(1) + '%' : 'N/A';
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

function displaySearchResults(data, messageBox, resultsContainer) {
  resultsContainer.innerHTML = '';
  messageBox.innerHTML = '';

  // WAF blocked
  if (data.blocked === true) {
    showWafBlock(messageBox, data);
    return;
  }

  // Generic error
  if (data.error) {
    messageBox.style.color = 'red';
    messageBox.textContent = data.error;
    return;
  }

  // Normal results
  if (data.results && data.results.length) {
    const heading = document.createElement('h2');
    heading.textContent = 'Search Results for: ' + data.searchTerm;
    resultsContainer.appendChild(heading);

    data.results.forEach(function(item) {
      var div = document.createElement('div');
      div.className = 'story';
      div.innerHTML = '<h3>' + escHtml(item.title) + '</h3><p>' + escHtml(item.description) + '</p>';
      resultsContainer.appendChild(div);
    });
  } else {
    messageBox.style.color = '#555';
    messageBox.textContent = 'No results found.';
  }
}

async function performSearch(query) {
  var messageBox      = document.getElementById('messageBox');
  var resultsContainer = document.getElementById('searchResults');
  if (!messageBox || !resultsContainer) return;

  messageBox.textContent = 'Searching...';
  messageBox.style.color = '#555';
  resultsContainer.innerHTML = '';

  try {
    var response = await fetch('/api/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ searchFor: query })
    });
    var data = await response.json();
    displaySearchResults(data, messageBox, resultsContainer);
  } catch (err) {
    messageBox.style.color = 'red';
    messageBox.textContent = 'Unable to complete search. Please try again later.';
  }
}

document.addEventListener('DOMContentLoaded', function() {
  var searchForm  = document.getElementById('searchForm');
  var searchInput = document.getElementById('searchFor');

  // If arrived via ?q=... (e.g. from home page search box)
  var params = new URLSearchParams(window.location.search);
  var query  = params.get('q');
  if (query && searchInput) {
    searchInput.value = query;
    performSearch(query);
  }

  if (searchForm) {
    searchForm.addEventListener('submit', function(event) {
      event.preventDefault();
      var value = searchInput ? searchInput.value.trim() : '';
      if (value) performSearch(value);
    });
  }
});
