/* script.js — Coffea (полный флоу: корзина → контакты → оплата) */
document.addEventListener('DOMContentLoaded', function () {

  var cart = [];

  /* ══ TOAST ══ */
  function toast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._t);
    t._t = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }

  /* ══ КОРЗИНА ══ */
  function cartCount() { return cart.reduce(function (s, i) { return s + i.qty; }, 0); }
  function cartSum()   { return cart.reduce(function (s, i) { return s + i.price * i.qty; }, 0); }

  function badge() {
    var b = document.getElementById('cartBadge');
    var n = cartCount();
    b.textContent = n;
    b.style.display = n > 0 ? 'flex' : 'none';
  }

  function addToCart(name, price) {
    var f = cart.find(function (i) { return i.name === name; });
    if (f) f.qty++; else cart.push({ name: name, price: price, qty: 1 });
    badge();
    toast('«' + name + '» добавлен в корзину');
  }

  function renderCart() {
    var list  = document.getElementById('cartList');
    var total = document.getElementById('cartTotal');
    if (cart.length === 0) {
      list.innerHTML = '<p class="cart-empty">Корзина пуста</p>';
      total.textContent = '0 ₽';
      return;
    }
    list.innerHTML = cart.map(function (item, idx) {
      return '<div class="cart-item">' +
        '<span class="ci-name">' + item.name + '</span>' +
        '<div class="ci-right">' +
          '<button class="ci-minus" data-i="' + idx + '">−</button>' +
          '<span class="ci-qty">'  + item.qty + '</span>' +
          '<button class="ci-plus"  data-i="' + idx + '">+</button>' +
          '<button class="ci-del"   data-i="' + idx + '">✕</button>' +
          '<span class="ci-price">' + (item.price * item.qty) + ' ₽</span>' +
        '</div></div>';
    }).join('');
    total.textContent = cartSum() + ' ₽';

    list.querySelectorAll('.ci-minus').forEach(function (b) {
      b.onclick = function () {
        var i = +b.dataset.i;
        if (cart[i].qty > 1) cart[i].qty--; else cart.splice(i, 1);
        renderCart(); badge();
      };
    });
    list.querySelectorAll('.ci-plus').forEach(function (b) {
      b.onclick = function () { cart[+b.dataset.i].qty++; renderCart(); badge(); };
    });
    list.querySelectorAll('.ci-del').forEach(function (b) {
      b.onclick = function () { cart.splice(+b.dataset.i, 1); renderCart(); badge(); };
    });
  }

  /* ══ ШАГИ МОДАЛЬНОГО ОКНА ══ */
  var overlay = document.getElementById('modalOverlay');

  function showStep(id) {
    ['stepCart','stepContacts','stepPayment','stepSuccess'].forEach(function (s) {
      document.getElementById(s).classList.add('hidden');
    });
    document.getElementById(id).classList.remove('hidden');

    // Прогресс
    var map = { stepCart: 1, stepContacts: 2, stepPayment: 3, stepSuccess: 3 };
    var cur = map[id] || 1;
    [1,2,3].forEach(function (n) {
      var el = document.getElementById('step' + n + 'ind');
      el.classList.toggle('active', n <= cur);
      el.classList.toggle('done',   n < cur);
    });
  }

  function openModal() {
    renderCart();
    showStep('stepCart');
    overlay.classList.add('open');
  }
  function closeModal() { overlay.classList.remove('open'); }

  document.getElementById('modalClose').onclick  = closeModal;
  overlay.addEventListener('click', function (e) { if (e.target === overlay) closeModal(); });

  /* Открытие через иконку корзины */
  document.getElementById('cartIcon').onclick = openModal;

  /* Шаг 1 → продолжить покупки */
  document.getElementById('continueShop').onclick = closeModal;

  /* Шаг 1 → к контактам */
  document.getElementById('goToContacts').onclick = function () {
    if (cart.length === 0) { toast('Добавьте хотя бы один товар'); return; }
    showStep('stepContacts');
  };

  /* Шаг 2 → назад */
  document.getElementById('backToCart').onclick = function () { renderCart(); showStep('stepCart'); };

  /* Шаг 2 → к оплате */
  document.getElementById('goToPayment').onclick = function () {
    var name  = document.getElementById('fName').value.trim();
    var phone = document.getElementById('fPhone').value.trim();
    if (!name || !phone) { toast('Заполните имя и телефон'); return; }
    renderSummary();
    showStep('stepPayment');
  };

  /* Сводка заказа на шаге 3 */
  function renderSummary() {
    var box = document.getElementById('orderSummary');
    box.innerHTML = '<div class="summary-items">' +
      cart.map(function (i) {
        return '<div class="summary-row"><span>' + i.name + ' × ' + i.qty + '</span><span>' + (i.price * i.qty) + ' ₽</span></div>';
      }).join('') +
      '<div class="summary-total"><span>Итого</span><span>' + cartSum() + ' ₽</span></div>' +
      '<div class="summary-contact"><span>👤 ' + document.getElementById('fName').value + '</span>' +
      '<span>📞 ' + document.getElementById('fPhone').value + '</span></div>' +
    '</div>';
  }

  /* Переключение полей карты */
  document.querySelectorAll('input[name="payment"]').forEach(function (r) {
    r.onchange = function () {
      document.getElementById('cardFields').style.display =
        r.value === 'card' ? 'block' : 'none';
    };
  });

  /* Шаг 3 → назад */
  document.getElementById('backToContacts').onclick = function () { showStep('stepContacts'); };

  /* Шаг 3 → подтвердить */
  document.getElementById('confirmOrder').onclick = function () {
    var method = document.querySelector('input[name="payment"]:checked').value;
    if (method === 'card') {
      var card = document.getElementById('fCard').value.replace(/\s/g,'');
      var exp  = document.getElementById('fExpiry').value;
      var cvv  = document.getElementById('fCvv').value;
      if (card.length < 16 || exp.length < 5 || cvv.length < 3) {
        toast('Заполните данные карты корректно'); return;
      }
    }
    cart = [];
    badge();
    showStep('stepSuccess');
  };

  document.getElementById('closeSuccess').onclick = closeModal;

  /* ══ КНОПКИ «ЗАКАЖИТЕ» НА КАРТОЧКАХ ══ */
  document.querySelectorAll('.btn-order').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var name  = btn.closest('.card-body').querySelector('.card-name').textContent;
      var price = parseInt(btn.closest('.card-body').querySelector('.card-price').textContent);
      addToCart(name, price);
      var orig = btn.textContent;
      btn.textContent = '✓ В корзине';
      btn.style.background = '#2e7d32';
      setTimeout(function () { btn.textContent = orig; btn.style.background = ''; }, 1600);
    });
  });

  /* ══ ИЗБРАННОЕ ══ */
  document.querySelectorAll('.wish-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      btn.classList.toggle('active');
      var name = btn.closest('.card').querySelector('.card-name').textContent;
      btn.textContent = btn.classList.contains('active') ? '♥' : '♡';
      toast(btn.classList.contains('active') ? '«' + name + '» в избранном' : '«' + name + '» удалён');
    });
  });

  /* ══ HERO «ЗАКАЖИТЕ» ══ */
  document.querySelector('.btn-hero').addEventListener('click', function (e) {
    e.preventDefault();
    document.getElementById('coffee').scrollIntoView({ behavior: 'smooth' });
  });

  /* ══ «ИЗУЧИТЕ НАШИ ПРОДУКТЫ» ══ */
  document.querySelector('.btn-explore').addEventListener('click', function (e) {
    e.preventDefault();
    document.getElementById('coffee').scrollIntoView({ behavior: 'smooth' });
  });

  /* ══ КАТЕГОРИИ ══ */
  document.querySelectorAll('.cat-item').forEach(function (item) {
    item.addEventListener('click', function () {
      document.querySelectorAll('.cat-item').forEach(function (i) { i.classList.remove('active'); });
      item.classList.add('active');
      document.getElementById(item.dataset.target).scrollIntoView({ behavior: 'smooth' });
    });
  });

  /* ══ NAV ССЫЛКИ ══ */
  document.querySelectorAll('.nav-links a').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (id === '#') { window.scrollTo({ top: 0, behavior: 'smooth' }); e.preventDefault(); return; }
      var el = document.querySelector(id);
      if (el) { e.preventDefault(); el.scrollIntoView({ behavior: 'smooth' }); }
    });
  });

  /* ══ ТЕНЬ НАВБАРА ══ */
  window.addEventListener('scroll', function () {
    document.querySelector('nav').style.boxShadow =
      window.scrollY > 40 ? '0 2px 16px rgba(0,0,0,.5)' : 'none';
  });

  /* ══ КАРУСЕЛИ — стрелки убраны ══ */

  /* ══ ПОДПИСКА ══ */
  document.getElementById('nlBtn').addEventListener('click', function () {
    var input = document.getElementById('nlEmail');
    var email = input.value.trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      input.style.borderColor = '#c0392b'; input.focus();
      toast('Введите корректный email'); return;
    }
    input.style.borderColor = '';
    input.value = '';
    toast('Скидка 15% отправлена на ' + email + ' 🎉');
    var btn = document.getElementById('nlBtn');
    btn.textContent = '✓ Готово!';
    setTimeout(function () { btn.textContent = 'Подписаться'; }, 2500);
  });

  /* ══ ФОРМАТИРОВАНИЕ НОМЕРА КАРТЫ ══ */
  var fCard = document.getElementById('fCard');
  if (fCard) {
    fCard.addEventListener('input', function () {
      var v = fCard.value.replace(/\D/g,'').substring(0,16);
      fCard.value = v.replace(/(.{4})/g,'$1 ').trim();
    });
  }
  var fExpiry = document.getElementById('fExpiry');
  if (fExpiry) {
    fExpiry.addEventListener('input', function () {
      var v = fExpiry.value.replace(/\D/g,'').substring(0,4);
      if (v.length >= 2) v = v.substring(0,2) + '/' + v.substring(2);
      fExpiry.value = v;
    });
  }

});
