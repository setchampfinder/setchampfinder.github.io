(async () => {
  const V = window.__variant;
  const pin = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6-5.3-6-11a6 6 0 0 1 12 0c0 5.7-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/></svg>';
  const cal = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="1.5"/><path d="M4 10h16M9 3v4M15 3v4M12 13v5M9.5 15.5h5"/></svg>';
  const css = document.createElement('style');
  css.textContent = `
  .x-row{grid-column:1/-1;display:flex;border-top:1px solid var(--line);margin:2px -13px -13px;}
  .x-row button{flex:1;display:flex;align-items:center;justify-content:center;gap:7px;height:46px;border:0;background:transparent;color:var(--green-dark);font:700 14px var(--body, inherit);cursor:pointer}
  .x-row button+button{border-left:1px solid var(--line)}
  .x-row button.saved{color:var(--orange)}
  .x-row .heart{font-size:19px;line-height:1}
  .v-a .event-card .card-actions{display:none}
  .v-a .event-card .card-bottom{padding-right:0}
  
  .v-b .card-bottom{padding-right:0}
  .v-b .card-actions{display:none}
  .x-icons{grid-column:1/-1;display:flex;justify-content:flex-end;gap:6px;margin:-4px -4px -4px 0}
  .x-icons button{width:44px;height:40px;font-family:inherit;border:1px solid var(--line-strong);border-radius:20px;background:transparent;color:var(--green-dark);display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:20px}
  .x-icons .x-lbl{display:flex;align-items:center;gap:6px;width:auto;padding:0 12px;font-size:14px;font-weight:700}
  .v-c .event-card:not(.x-open) .x-row{display:none}
  .v-c .event-card .card-bottom{padding-right:40px}
  .v-c .event-card.x-open .card-actions{display:none}
  .v-c .event-card.x-open .card-bottom{padding-right:0}
  .x-hint{color:var(--muted);font-size:12px;margin-left:4px}
  `;
  document.head.append(css);
  document.body.classList.add('v-' + V);
  const cards = [...document.querySelectorAll('.event-card')];
  cards.forEach((card, i) => {
    if (V === 'a' || V === 'c') {
      const row = document.createElement('div');
      row.className = 'x-row';
      row.innerHTML = '<button>' + pin + 'Directions</button><button>' + cal + 'Calendar</button><button class="' + (i === 1 ? 'saved' : '') + '"><span class="heart">' + (i === 1 ? '♥' : '♡') + '</span>' + (i === 1 ? 'Saved' : 'Save') + '</button>';
      card.append(row);
      if (V === 'c' && i === 0) card.classList.add('x-open', 'selected');
    }
    if (V === 'b') {
      const row = document.createElement('div');
      row.className = 'x-icons';
      row.innerHTML = '<button class="x-lbl">' + pin + 'Directions</button><button class="x-lbl">' + cal + 'Calendar</button><button aria-label="Save" style="color:' + (i === 1 ? 'var(--orange)' : 'var(--muted)') + '">' + (i === 1 ? '♥' : '♡') + '</button>';
      card.append(row);
    }
  });
  const first = cards[0];
  const y = first.getBoundingClientRect().top + scrollY - 14;
  document.body.style.transform = 'translateY(-' + y + 'px)';
})();
