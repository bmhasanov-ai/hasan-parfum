(function () {
  'use strict';
  document.documentElement.classList.add('js');
  var menu = window.HASAN_MENU || { sizes: [], products: [] };
  var money = new Intl.NumberFormat('ru-RU');
  var productById = {};
  menu.products.forEach(function (product) { productById[product.id] = product; });

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
  }
  function rubles(value) { return money.format(value) + ' ₽'; }
  function getPrice(volume) {
    var match = menu.sizes.find(function (item) { return item.volume === Number(volume); });
    return match ? match.price : 0;
  }
  function aromaUrl(product) { return 'aroma.html?id=' + encodeURIComponent(product.id); }
  function imageUrl(product) { return 'assets/fragrance/' + encodeURIComponent(product.image); }
  function imageStyle(product) {
    var positions = ['0% 0%', '100% 0%', '0% 100%', '100% 100%'];
    return "background-image:url('" + imageUrl(product) + "');background-size:200% 200%;background-position:" + positions[Number(product.panel) || 0] + ';';
  }

  var menuToggle = document.querySelector('.menu-toggle');
  if (menuToggle) {
    menuToggle.addEventListener('click', function () {
      var nav = document.getElementById('site-nav');
      var open = menuToggle.getAttribute('aria-expanded') === 'true';
      menuToggle.setAttribute('aria-expanded', String(!open));
      if (nav) nav.classList.toggle('is-open', !open);
    });
  }
  document.querySelectorAll('.site-nav a').forEach(function (link) {
    link.addEventListener('click', function () {
      var nav = document.getElementById('site-nav');
      if (nav) nav.classList.remove('is-open');
      if (menuToggle) menuToggle.setAttribute('aria-expanded', 'false');
    });
  });

  var storedCart = [];
  try { storedCart = JSON.parse(localStorage.getItem('hasan-parfum-cart') || '[]'); } catch (error) { storedCart = []; }
  if (!Array.isArray(storedCart)) storedCart = [];
  var validVolumes = menu.sizes.map(function (item) { return Number(item.volume); });
  var cart = [];
  storedCart.forEach(function (line) {
    if (!line || typeof line.id !== 'string' || !productById[line.id]) return;
    var volume = Number(line.volume), quantity = Number(line.quantity);
    if (validVolumes.indexOf(volume) === -1 || !Number.isSafeInteger(quantity) || quantity < 1) return;
    var existing = cart.find(function (item) { return item.id === line.id && Number(item.volume) === volume; });
    if (existing) existing.quantity += quantity;
    else cart.push({ id: line.id, volume: volume, quantity: quantity });
  });
  try { localStorage.setItem('hasan-parfum-cart', JSON.stringify(cart)); } catch (error) { /* Хранилище может быть отключено браузером. */ }
  function saveCart() {
    try { localStorage.setItem('hasan-parfum-cart', JSON.stringify(cart)); } catch (error) { /* Сайт продолжает работать, если хранилище недоступно. */ }
    renderCart();
  }
  function cartQuantity() {
    return cart.reduce(function (sum, line) { return sum + line.quantity; }, 0);
  }
  function cartTotal() {
    return cart.reduce(function (sum, line) { return sum + getPrice(line.volume) * line.quantity; }, 0);
  }
  function cardSelections(id) {
    return cart.filter(function (line) { return line.id === id; }).sort(function (a, b) { return a.volume - b.volume; });
  }
  function renderCardSelections() {
    document.querySelectorAll('[data-card-selected]').forEach(function (node) {
      var id = node.dataset.cardSelected;
      var lines = cardSelections(id);
      if (!lines.length) { node.innerHTML = ''; node.hidden = true; return; }
      node.hidden = false;
      node.innerHTML = '<span class="selected-label">В корзине</span><div class="selected-volumes">' + lines.map(function (line) {
        return '<div class="selected-volume"><span>' + line.volume + ' мл · ' + line.quantity + ' шт.</span><button type="button" class="selected-add" data-add-existing="' + escapeHtml(id) + '" data-add-volume="' + line.volume + '" aria-label="Добавить ещё ' + line.volume + ' мл">＋</button></div>';
      }).join('') + '</div>';
    });
    document.querySelectorAll('[data-add-existing]').forEach(function (button) {
      button.addEventListener('click', function () { addToCart(button.dataset.addExisting, Number(button.dataset.addVolume)); });
    });
  }
  function renderCartPage() {
    var host = document.querySelector('[data-cart-page-lines]');
    if (!host) return;
    var empty = document.querySelector('[data-cart-page-empty]');
    var content = document.querySelector('[data-cart-page-content]');
    if (!cart.length) {
      host.innerHTML = '';
      if (empty) empty.hidden = false;
      if (content) content.hidden = true;
      return;
    }
    if (empty) empty.hidden = true;
    if (content) content.hidden = false;
    host.innerHTML = cart.map(function (line, index) {
      var product = productById[line.id];
      return '<article class="cart-page-line"><a class="cart-page-thumb" href="' + aromaUrl(product) + '" style="' + imageStyle(product) + '" aria-label="Открыть ' + escapeHtml(product.name) + '"></a><div class="cart-page-info"><a class="cart-page-name" href="' + aromaUrl(product) + '">' + escapeHtml(product.name) + '</a><span>' + line.volume + ' мл · ' + rubles(getPrice(line.volume)) + ' за единицу</span><div class="quantity-control"><button type="button" data-quantity="-1" data-index="' + index + '" aria-label="Уменьшить количество">−</button><strong>' + line.quantity + '</strong><button type="button" data-quantity="1" data-index="' + index + '" aria-label="Увеличить количество">＋</button></div></div><strong class="cart-page-line-total">' + rubles(getPrice(line.volume) * line.quantity) + '</strong><button class="cart-page-remove" type="button" data-delete-line="' + index + '" aria-label="Удалить ' + escapeHtml(product.name) + '">×</button></article>';
    }).join('');
    host.querySelectorAll('[data-quantity]').forEach(function (button) {
      button.addEventListener('click', function () {
        var line = cart[Number(button.dataset.index)];
        if (!line) return;
        line.quantity += Number(button.dataset.quantity);
        if (line.quantity < 1) cart.splice(Number(button.dataset.index), 1);
        saveCart();
      });
    });
    host.querySelectorAll('[data-delete-line]').forEach(function (button) {
      button.addEventListener('click', function () { cart.splice(Number(button.dataset.deleteLine), 1); saveCart(); });
    });
    var totalNode = document.querySelector('[data-cart-total]');
    if (totalNode) totalNode.textContent = rubles(cartTotal());
  }
  function renderCart() {
    document.querySelectorAll('[data-cart-count]').forEach(function (node) { node.textContent = cartQuantity(); });
    document.querySelectorAll('[data-cart-dock-total]').forEach(function (node) { node.textContent = rubles(cartTotal()); });
    document.querySelectorAll('[data-cart-dock-count]').forEach(function (node) { var count = cartQuantity(); var lastTwo = count % 100; var last = count % 10; var word = last === 1 && lastTwo !== 11 ? 'позиция' : (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14) ? 'позиции' : 'позиций'); node.textContent = count + ' ' + word; });
    var linesNode = document.querySelector('[data-cart-lines]');
    if (linesNode) {
      var empty = document.querySelector('[data-cart-empty]');
      var footer = document.querySelector('[data-cart-footer]');
      if (!cart.length) {
        linesNode.innerHTML = '';
        if (empty) empty.hidden = false;
        if (footer) footer.hidden = true;
      } else {
        if (empty) empty.hidden = true;
        if (footer) footer.hidden = false;
        linesNode.innerHTML = cart.map(function (line, index) {
          var product = productById[line.id];
          var amount = getPrice(line.volume) * line.quantity;
          return '<div class="cart-line"><div><div class="cart-line-name">' + escapeHtml(product.name) + '</div><div class="cart-line-meta">' + line.volume + ' мл · ' + line.quantity + ' шт.</div><button class="cart-line-remove" type="button" data-remove-line="' + index + '">Убрать</button></div><strong class="cart-line-price">' + rubles(amount) + '</strong></div>';
        }).join('');
        linesNode.querySelectorAll('[data-remove-line]').forEach(function (button) {
          button.addEventListener('click', function () { cart.splice(Number(button.dataset.removeLine), 1); saveCart(); });
        });
      }
      var totalNode = document.querySelector('[data-cart-total]');
      if (totalNode) totalNode.textContent = rubles(cartTotal());
    }
    renderCardSelections();
    renderCartPage();
  }
  function addToCart(id, volume) {
    if (!productById[id] || validVolumes.indexOf(Number(volume)) === -1) return;
    var found = cart.find(function (line) { return line.id === id && Number(line.volume) === Number(volume); });
    if (found) found.quantity += 1;
    else cart.push({ id: id, volume: Number(volume), quantity: 1 });
    saveCart();
  }
  renderCart();
  window.addEventListener('storage', function (event) { if (event.key === 'hasan-parfum-cart') window.location.reload(); });

  function volumeChoices(selected) {
    return '<div class="volume-options" role="group" aria-label="Выбрать объём">' + menu.sizes.map(function (size) {
      var isSelected = Number(selected) === size.volume;
      return '<button class="volume-option" type="button" data-volume="' + size.volume + '" aria-pressed="' + String(isSelected) + '">' + size.volume + ' мл</button>';
    }).join('') + '</div>';
  }
  function bindVolumePicker(root, priceNode, chooseButton) {
    var selected = 0;
    var warning = root.querySelector('.volume-warning');
    var timer;
    root.querySelectorAll('[data-volume]').forEach(function (button) {
      button.addEventListener('click', function () {
        selected = Number(button.dataset.volume);
        root.querySelectorAll('[data-volume]').forEach(function (other) { other.setAttribute('aria-pressed', String(other === button)); });
        if (priceNode) priceNode.textContent = rubles(getPrice(selected));
        if (chooseButton) {
          chooseButton.dataset.selectedVolume = String(selected);
          chooseButton.setAttribute('aria-disabled', 'false');
        }
        if (warning) warning.hidden = true;
      });
    });
    if (chooseButton) {
      chooseButton.addEventListener('click', function () {
        var volume = Number(chooseButton.dataset.selectedVolume || selected);
        if (!volume) {
          chooseButton.setAttribute('aria-disabled', 'true');
          if (warning) {
            warning.hidden = false;
            window.clearTimeout(timer);
            timer = window.setTimeout(function () { warning.hidden = true; }, 2800);
          }
          return;
        }
        var id = chooseButton.dataset.productId;
        addToCart(id, volume);
        chooseButton.textContent = 'Добавлено ✓';
        window.setTimeout(function () { chooseButton.textContent = 'Выбрать'; }, 1400);
      });
    }
  }

  function renderCatalog() {
    var grid = document.getElementById('product-grid');
    if (!grid) return;
    var search = document.getElementById('perfume-search');
    var count = document.querySelector('[data-catalog-count]');
    function normalizeSearch(value) {
      return value.toLowerCase().replace(/ё/g, 'е')
        .normalize('NFD').replace(/([a-z])\p{M}+/gu, '$1')
        .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    }
    var searchIndex = menu.products.map(function (product) {
      return {
        product: product,
        text: normalizeSearch([
          product.name, product.reference, product.top, product.heart,
          product.base, product.family, product.short
        ].join(' '))
      };
    });
    function draw() {
      var query = normalizeSearch(search ? search.value : '');
      var terms = query ? query.split(' ') : [];
      var results = searchIndex.filter(function (entry) {
        return terms.every(function (term) { return entry.text.includes(term); });
      }).map(function (entry) { return entry.product; });
      if (count) count.textContent = 'Найдено: ' + results.length;
      if (!results.length) {
        grid.innerHTML = '<p class="no-results">Ничего не найдено. Попробуйте другое название или ноту.</p>';
        return;
      }
      grid.innerHTML = results.map(function (product, index) {
        return '<article class="product-card" data-card-id="' + escapeHtml(product.id) + '"><a class="product-visual" style="' + imageStyle(product) + '" href="' + aromaUrl(product) + '" aria-label="Флакон и ноты аромата ' + escapeHtml(product.name) + '"><span class="visual-caption">HASAN PARFUM</span></a><div class="product-content"><p class="product-number">' + String(menu.products.indexOf(product) + 1).padStart(2, '0') + ' · ' + escapeHtml(product.family) + '</p><h3 class="product-title"><a href="' + aromaUrl(product) + '">' + escapeHtml(product.name) + '</a></h3><p class="product-reference">Аромат-ориентир: ' + escapeHtml(product.reference) + '</p><p class="product-description">' + escapeHtml(product.short) + '</p><span class="volume-label">Объём</span>' + volumeChoices(0) + '<div class="product-action-row"><strong class="product-price" data-card-price>Выберите мл</strong><button class="choose-button" type="button" data-product-id="' + escapeHtml(product.id) + '" aria-disabled="true">Выбрать</button><span class="volume-warning" role="alert" hidden>Выберите объём</span></div><div class="card-selected" data-card-selected="' + escapeHtml(product.id) + '" hidden></div></div></article>';
      }).join('');
      grid.querySelectorAll('.product-card').forEach(function (card, index) {
        card.classList.add('reveal', ['reveal--rise', 'reveal--left', 'reveal--center'][index % 3]);
        card.style.setProperty('--reveal-delay', (index % 3) * 80 + 'ms');
        var button = card.querySelector('.choose-button');
        bindVolumePicker(card, card.querySelector('[data-card-price]'), button);
      });
      renderCardSelections();
      observeReveals(grid.querySelectorAll('.product-card'));
    }
    if (search) {
      search.addEventListener('input', draw);
      var titleSearch = document.querySelector('.title-search');
      if (titleSearch) {
        titleSearch.addEventListener('click', function (event) {
          if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
          search.focus({ preventScroll: true });
        });
      }
      if (window.location.hash === '#perfume-search') {
        search.focus({ preventScroll: true });
      }
    }
    draw();
  }
  renderCatalog();

  function renderAromaDetail() {
    var host = document.getElementById('aroma-detail');
    if (!host) return;
    var id = new URLSearchParams(window.location.search).get('id');
    var product = productById[id];
    if (!product) {
      host.innerHTML = '<div class="detail-copy"><p class="eyebrow">АРОМАТ НЕ НАЙДЕН</p><h1>Вернитесь<br><em>к коллекции</em></h1><a class="title-search" href="index.html#perfume-search">Поиск по каталогу <span aria-hidden="true">→</span></a></div>';
      return;
    }
    document.title = product.name + ' — Hasan Parfum';
    host.innerHTML = '<div class="detail-image" role="img" aria-label="Флакон Hasan Parfum с нотами аромата ' + escapeHtml(product.name) + '" style="' + imageStyle(product) + '"></div><div class="detail-copy"><p class="detail-number">АРОМАТ ' + String(menu.products.indexOf(product) + 1).padStart(2, '0') + ' · ' + escapeHtml(product.family) + '</p><h1>' + escapeHtml(product.name) + '</h1><p class="detail-reference">Ориентир: ' + escapeHtml(product.reference) + '</p><p class="detail-summary">' + escapeHtml(product.short) + '</p><a class="title-search" href="index.html#perfume-search">Поиск по каталогу <span aria-hidden="true">→</span></a><div class="note-blocks"><div class="note-block"><span>Верхние ноты</span><p>' + escapeHtml(product.top) + '</p></div><div class="note-block"><span>Ноты сердца</span><p>' + escapeHtml(product.heart) + '</p></div><div class="note-block"><span>Базовые ноты</span><p>' + escapeHtml(product.base) + '</p></div></div><div class="detail-advice"><div><span>Кому подходит</span><strong>' + escapeHtml(product.suits) + '</strong></div><div><span>Когда носить</span><strong>' + escapeHtml(product.season) + '</strong></div></div><a class="source-link" href="' + escapeHtml(product.source) + '" target="_blank" rel="noopener">Свериться с описанием на Randewoo ↗</a><div class="detail-buy"><span class="volume-label">Выберите объём</span>' + volumeChoices(0) + '<div class="product-action-row"><strong class="detail-buy-price" data-detail-price>Выберите мл</strong><button class="choose-button" type="button" data-product-id="' + escapeHtml(product.id) + '" aria-disabled="true">Выбрать</button><span class="volume-warning" role="alert" hidden>Выберите объём</span></div></div><p class="fine-print">Подсказки по нотам и сезону помогут сориентироваться; восприятие аромата индивидуально.</p></div>';
    bindVolumePicker(host, host.querySelector('[data-detail-price]'), host.querySelector('.choose-button'));
    observeReveals(host.querySelectorAll('.detail-image, .detail-copy'));
  }
  renderAromaDetail();

  var clearCartButton = document.querySelector('[data-clear-cart]');
  if (clearCartButton) clearCartButton.addEventListener('click', function () { cart.length = 0; saveCart(); });

  var checkoutForm = document.getElementById('checkout-form');
  var fulfillmentSelect = document.getElementById('fulfillment');
  var addressField = document.getElementById('delivery-address-field');
  var addressInput = document.getElementById('delivery-address');
  function updateAddressField() {
    var delivery = fulfillmentSelect && fulfillmentSelect.value === 'delivery';
    if (addressField) addressField.hidden = !delivery;
    if (addressInput) addressInput.required = Boolean(delivery);
  }
  if (fulfillmentSelect) {
    fulfillmentSelect.addEventListener('change', updateAddressField);
    updateAddressField();
  }
  function buildOrderText() {
    if (!cart.length) return '';
    var formData = checkoutForm ? new FormData(checkoutForm) : null;
    var customerName = formData ? String(formData.get('customerName') || '').trim() : '';
    var fulfillment = formData && formData.get('fulfillment') === 'delivery' ? 'Доставка' : 'Самовывоз';
    var address = fulfillment === 'Доставка' && formData ? String(formData.get('address') || '').trim() : '';
    var comment = formData ? String(formData.get('comment') || '').trim() : '';
    var lines = cart.map(function (line) {
      var product = productById[line.id];
      var amount = getPrice(line.volume) * line.quantity;
      return '• ' + product.name + ' — ' + line.volume + ' мл × ' + line.quantity + ' шт. — ' + rubles(amount);
    });
    var parts = ['Заказ Hasan Parfum', 'Имя: ' + customerName, 'Способ получения: ' + fulfillment];
    if (address) parts.push('Адрес: ' + address);
    if (comment) parts.push('Комментарий: ' + comment);
    parts.push('', 'Состав заказа:', lines.join('\n'), 'Итого: ' + rubles(cartTotal()));
    return parts.join('\n');
  }
  var copyButton = document.querySelector('[data-copy-order]');
  function copyOrder() {
    var status = document.querySelector('[data-copy-status]');
    if (!cart.length) {
      if (status) status.textContent = 'Корзина пуста. Добавьте аромат, чтобы подготовить заказ.';
      return;
    }
    if (checkoutForm && !checkoutForm.reportValidity()) return;
    var text = buildOrderText();
    function copied() { if (status) status.textContent = 'Заказ скопирован. Его можно вставить в сообщение Hasan Parfum.'; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(copied).catch(function () { fallbackCopy(text, copied, status); });
    } else fallbackCopy(text, copied, status);
  }
  if (copyButton) copyButton.addEventListener('click', copyOrder);
  if (checkoutForm) checkoutForm.addEventListener('submit', function (event) {
    event.preventDefault();
    var status = document.querySelector('[data-copy-status]');
    if (!cart.length) {
      if (status) status.textContent = 'Корзина пуста. Добавьте аромат, чтобы оформить заказ.';
      return;
    }
    updateAddressField();
    if (!checkoutForm.reportValidity()) return;
    var text = buildOrderText();
    if (status) status.textContent = 'Нажмите «Отправить» в Telegram.';
    window.open('https://t.me/khasanbm?text=' + encodeURIComponent(text), '_blank', 'noopener');
  });
  function fallbackCopy(text, onSuccess, status) {
    var area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed'; area.style.opacity = '0';
    document.body.appendChild(area); area.select();
    try { if (document.execCommand('copy')) onSuccess(); else if (status) status.textContent = 'Выделите и скопируйте список заказа вручную.'; }
    catch (error) { if (status) status.textContent = 'Выделите и скопируйте список заказа вручную.'; }
    document.body.removeChild(area);
  }

  var quiz = document.getElementById('scent-quiz');
  if (quiz) {
    quiz.addEventListener('submit', function (event) {
      event.preventDefault();
      var data = new FormData(quiz);
      var answers = [data.get('mood'), data.get('occasion'), data.get('notes')];
      var scored = menu.products.map(function (product) {
        var score = 0;
        answers.forEach(function (answer) { if (answer && product.tags.indexOf(answer) !== -1) score += 1; });
        if (data.get('mood') === 'wood' && product.tags.indexOf('wood') !== -1) score += 1;
        if (data.get('mood') === 'warm' && product.tags.indexOf('warm') !== -1) score += 1;
        if (data.get('mood') === 'bold' && product.tags.indexOf('bold') !== -1) score += 1;
        return { product: product, score: score };
      }).sort(function (a, b) { return b.score - a.score || menu.products.indexOf(a.product) - menu.products.indexOf(b.product); }).slice(0, 3);
      var results = document.getElementById('quiz-results');
      if (!results) return;
      results.hidden = false;
      results.innerHTML = '<p class="eyebrow">ВАМ МОГУТ ПОНРАВИТЬСЯ</p><h2>Начните знакомство<br><em>с этих ароматов</em></h2><p class="fine-print">Подбор основан на ваших ответах и описаниях коллекции.</p><div class="quiz-result-list">' + scored.map(function (item) {
        return '<div class="quiz-result"><div><strong>' + escapeHtml(item.product.name) + '</strong><div class="cart-line-meta">' + escapeHtml(item.product.family) + '</div></div><a href="' + aromaUrl(item.product) + '">Подробнее →</a></div>';
      }).join('') + '</div><a class="text-link" href="index.html#catalog">К полной коллекции <span>→</span></a>';
      results.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  function observeReveals(elements) {
    if (!elements || !elements.length) return;
    if (!('IntersectionObserver' in window)) {
      elements.forEach(function (element) { element.classList.add('is-visible'); });
      return;
    }
    if (!window.__hasanRevealObserver) {
      window.__hasanRevealObserver = new IntersectionObserver(function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
    }
    elements.forEach(function (element) { window.__hasanRevealObserver.observe(element); });
  }
  var revealSelectors = '.gift-section, .section-heading, .order-inner, .about-teaser, .advantage-grid article, .contact-strip-inner, .page-hero, .editorial-copy, .contact-page, .delivery-card, .faq-list details, .quiz-card, .quiz-heading';
  document.querySelectorAll(revealSelectors).forEach(function (element, index) {
    element.classList.add('reveal', ['reveal--rise', 'reveal--left', 'reveal--center', 'reveal--right'][index % 4]);
    observeReveals([element]);
  });
  observeReveals(document.querySelectorAll('.hero-brand-image'));
})();
