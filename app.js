
/* Script principal: inicializa componentes e comportamentos após o carregamento do DOM.
   - Carrega o menu dinâmico em `#menu-placeholder`.
   - Inicializa carrossel e funcionalidade da lista de compras (localStorage).
*/
document.addEventListener("DOMContentLoaded", function() {
  /* Lógica para carregar o menu */
  /* Encontra o placeholder do menu */
  const menuPlaceholder = document.getElementById('menu-placeholder');

  /* Se o placeholder existir na página, busca e insere o menu */
  if (menuPlaceholder) {
    fetch('menu.html')
      .then(response => {
        /* Verifica se a requisição foi bem sucedida */
        if (!response.ok) {
          throw new Error('Não foi possível carregar o menu.');
        }
        return response.text(); /* Converte a resposta para texto (HTML) */
      })
      .then(data => {
        /* Insere o HTML do menu dentro do placeholder */
        menuPlaceholder.innerHTML = data;
      })
      .catch(error => {
        console.error('Erro ao buscar o menu:', error);
        /* Mostrar uma mensagem de erro para o usuário */
        menuPlaceholder.innerHTML = '<p>Erro ao carregar o menu de navegação.</p>';
      });
  }

/* Lógica para o Carrossel de Imagens
       - O carrossel usa um esquemaque e clona o primeiro e o último slide para
         permitir um loop contínuo (sem salto perceptível que era um erro que estava acontecendo visualmente) ao aplicar translateX.
       - Cada item tem sua largura calculada dinamicamente para manter a fluidez.
    */
  const carouselInner = document.querySelector('.carousel-inner');
  const indicators = document.querySelectorAll('.indicator');
  const items = document.querySelectorAll('.carousel-item');

  /* Verifica se os elementos do carrossel existem na página antes de continuar */
  if (carouselInner && indicators.length > 0 && items.length > 0) {
    const totalItems = items.length; /* O número real de slides (3) */
    let currentIndex = 0;
    let intervalId;

    /* 1. Clonar o primeiro e o último item para um loop infinito e suave em ambas as direções */
    const firstItemClone = items[0].cloneNode(true);
    const lastItemClone = items[totalItems - 1].cloneNode(true);
    carouselInner.appendChild(firstItemClone);
    carouselInner.insertBefore(lastItemClone, items[0]);

    /* 2. Atualizar a lista de todos os itens e ajustar larguras */
    const allItems = document.querySelectorAll('.carousel-item');
    carouselInner.style.width = `${allItems.length * 100}%`;
    allItems.forEach(item => {
      item.style.width = `${100 / allItems.length}%`;
    });

    /* 3. Posição inicial: começar no primeiro item *real*, não no clone */
    carouselInner.style.transform = `translateX(-${100 / allItems.length}%)`;

    const moveToSlide = () => {
      currentIndex++;
      carouselInner.style.transition = 'transform 0.5s ease-in-out';
      const offset = -(currentIndex + 1) * (100 / allItems.length);
      carouselInner.style.transform = `translateX(${offset}%)`;

      /* Atualiza os indicadores */
      const indicatorIndex = currentIndex % totalItems;
      indicators.forEach((indicator, i) => {
        indicator.classList.toggle('active', i === indicatorIndex);
      });
    };

    /* 4. Lógica para o loop infinito */
    carouselInner.addEventListener('transitionend', () => {
      /* Se chegamos no clone do primeiro item (no final) */
      if (currentIndex >= totalItems) {
        currentIndex = 0;
        carouselInner.style.transition = 'none'; /* Desliga a animação para o salto */
        const offset = -(currentIndex + 1) * (100 / allItems.length);
        carouselInner.style.transform = `translateX(${offset}%)`;
      }
    });

    /* 5. Iniciar o carrossel */
    intervalId = setInterval(moveToSlide, 4000); /* 4 segundos por slide */
  }
  /* Fim da lógica do carrossel */

    /* Lista de compras (localStorage)
       - Persistência: usa a chave 'shoppingList' no localStorage (JSON).
       - Estrutura do item: { id, name, img, price, qty }.
       - Funções: getShoppingList, saveShoppingList, addToShoppingList,
         removeFromShoppingList, clearShoppingList, renderShoppingList.
    */
  function getShoppingList() {
    return JSON.parse(localStorage.getItem('shoppingList') || '[]');
  }
  function saveShoppingList(list) {
    localStorage.setItem('shoppingList', JSON.stringify(list));
  }
  function addToShoppingList(item) {
    const list = getShoppingList();
    const found = list.find(i => i.id === item.id);
    if (found) found.qty = (found.qty || 1) + 1;
    else list.push({ ...item, qty: 1 });
    saveShoppingList(list);
    renderShoppingList();
  }
  function removeFromShoppingList(id) {
    const list = getShoppingList().filter(i => i.id !== id);
    saveShoppingList(list);
    renderShoppingList();
  }
  function clearShoppingList() {
    localStorage.removeItem('shoppingList');
    renderShoppingList();
  }
  function renderShoppingList() {
    const el = document.getElementById('shopping-list');
    const totalEl = document.getElementById('shopping-total-amount');
    if (!el) {
      if (totalEl) totalEl.textContent = (0).toLocaleString('pt-BR',{style:'currency', currency:'BRL'});
      return;
    }
    const list = getShoppingList();
    if (!list.length) {
      el.innerHTML = '<li>Lista vazia</li>';
      if (totalEl) totalEl.textContent = (0).toLocaleString('pt-BR',{style:'currency', currency:'BRL'});
      return;
    }
    el.innerHTML = list.map(item => {
      const price = Number(item.price || 0);
      const subtotal = price * (item.qty || 1);
      return `
      <li data-id="${item.id}">
        <div class="item-left">
          <img src="${item.img || '/img/placeholder.png'}" alt="${item.name}">
          <button class="remove" data-id="${item.id}" aria-label="Remover ${item.name}">Remover</button>
        </div>
        <div class="item-main">
          <strong>${item.name}</strong>
          <span class="item-price">${price.toLocaleString('pt-BR',{style: 'currency', currency: 'BRL'})}</span>
          <span> x${item.qty}</span>
        </div>
        <div class="item-subtotal">${subtotal.toLocaleString('pt-BR',{style: 'currency', currency: 'BRL'})}</div>
      </li>
      `;
    }).join('');
    const totalAmount = list.reduce((sum, item) => sum + Number(item.price || 0) * (item.qty || 1), 0);
    if (totalEl) totalEl.textContent = totalAmount.toLocaleString('pt-BR',{style:'currency', currency:'BRL'});
  }

    /* Delegation: único listener para vários botões
       - .add-to-list: lê atributos data-* do botão e adiciona o item à lista.
       - .remove: remove item pelo data-id.
       Usamos delegação para simplificar e suportar itens renderizados dinamicamente.
    */
  document.addEventListener('click', function (e) {
    const addBtn = e.target.closest('.add-to-list');
    if (addBtn) {
      const card = addBtn.closest('.image-card');
      const id = addBtn.dataset.id;
      const name = addBtn.dataset.name;
      const price = parseFloat(addBtn.dataset.price || '0');
      const img = card.querySelector('img') ? card.querySelector('img').src : '';
      addToShoppingList({ id, name, img, price });
      const prev = addBtn.textContent;
      addBtn.textContent = 'Adicionado ✓';
      addBtn.disabled = true;
      setTimeout(() => { addBtn.textContent = prev; addBtn.disabled = false; }, 1200);
      return;
    }
    const removeBtn = e.target.closest('.remove');
    if (removeBtn) {
      removeFromShoppingList(removeBtn.dataset.id);
      return;
    }
  });

  /* limpa a lista */
  const clearBtn = document.getElementById('clear-list');
  if (clearBtn) clearBtn.addEventListener('click', clearShoppingList);

  /* Renderiza a lista de compras ao carregar a página */
  renderShoppingList();

});
