import TicketForm from './TicketForm';
import TicketView from './TicketView';

export default class HelpDesk {
  constructor(container, ticketService) {
    if (!(container instanceof HTMLElement)) {
      throw new Error('This is not HTML element!');
    }
    this.container = container;
    this.ticketService = ticketService;
    this.ticketToDelete = null;
  }

  init() {
    this.renderBaseHTML();
    this.initElements();
    this.registerEvents();
    this.refresh();
  }

  renderBaseHTML() {
    // 1. Создаем обертку для приложения HelpDesk
    const appWrapper = document.createElement('div');
    appWrapper.className = 'helpdesk-app-wrapper';

    // 2. Вставляем в неё только то, что относится к HelpDesk
    appWrapper.innerHTML = `
      <header class="helpdesk-header">
        <button id="add-ticket-btn" class="add-ticket-btn">Добавить тикет</button>
      </header>
      <main class="tickets-container" id="tickets-list"></main>

      <div class="modal-overlay hidden" id="ticket-modal">
        <div class="modal-content">
          <h3 class="modal-title" id="modal-title-text">Добавить тикет</h3>
          <form id="ticket-form">
            <input type="hidden" id="ticket-id" name="id">
            
            <div class="form-group">
              <label for="ticket-name">Краткое описание</label>
              <input type="text" id="ticket-name" class="form-control" name="name" required>
            </div>
            
            <div class="form-group">
              <label for="ticket-description">Подробное описание</label>
              <textarea id="ticket-description" class="form-control" name="description" rows="4"></textarea>
            </div>

            <div class="form-group">
              <label for="ticket-file">Прикрепить картинку</label>
              <input type="file" id="ticket-file" accept="image/*">
              
              <div id="current-file-container" class="hidden" style="margin-top: 8px; display: flex; align-items: center; gap: 10px;">
                <span id="current-file-name" style="font-size: 13px; color: #475569; max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">Картинка прикреплена</span>
                <button type="button" id="delete-current-file-btn" style="padding: 4px 8px; font-size: 12px; background-color: #fee2e2; color: #ef4444; border-radius: 4px; border: 1px solid #fca5a5;">Удалить</button>
              </div>
            </div>
            
            <div class="modal-actions">
              <button type="button" class="modal-btn modal-btn-cancel" id="cancel-modal-btn">Отмена</button>
              <button type="submit" class="modal-btn modal-btn-ok">Ок</button>
            </div>
          </form>
        </div>
      </div>

      <div class="modal-overlay hidden" id="delete-modal">
        <div class="modal-content">
          <h3 class="modal-title">Удалить тикет</h3>
          <p class="modal-text">Вы уверены, что хотите удалить этот тикет?</p>
          <div class="modal-actions">
            <button type="button" class="modal-btn modal-btn-cancel" id="cancel-delete-btn">Отмена</button>
            <button type="button" class="modal-btn modal-btn-ok" id="confirm-delete-btn">Ок</button>
          </div>
        </div>
      </div>
    `;

    // 3. Добавляем в контейнер, не очищая его (т.е. оставляя галерею)
    this.container.appendChild(appWrapper);
  }

  initElements() {
    this.listEl = this.container.querySelector('#tickets-list');
    this.ticketModal = new TicketForm(this.container.querySelector('#ticket-modal'));
    this.deleteModal = this.container.querySelector('#delete-modal');
  }

  registerEvents() {
    // Флаг, который запомнит, если юзер захочет очистить картинку в тикете
    let shouldDeleteOldImage = false;

    this.container.querySelector('#add-ticket-btn').addEventListener('click', () => {
      this.ticketModal.open('add');
      shouldDeleteOldImage = false;
      this.container.querySelector('#current-file-container').classList.add('hidden');
    });

    this.container.querySelector('#cancel-modal-btn').addEventListener('click', () => this.ticketModal.close());

    this.container.querySelector('#cancel-delete-btn').addEventListener('click', () => {
      this.deleteModal.classList.add('hidden');
      this.ticketToDelete = null;
    });

    this.ticketModal.form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const { id, name, description } = this.ticketModal.getValues
        ? this.ticketModal.getValues()
        : this.ticketModal.getData();
      const fileInput = this.container.querySelector('#ticket-file');

      let path = '';
      let fileUploaded = false;

      // 1. Сначала грузим файл, если он выбран заново
      if (fileInput.files[0]) {
        const formData = new FormData();
        formData.append('file', fileInput.files[0]);
        const res = await fetch('http://localhost:7070/?method=createFile', { method: 'POST', body: formData });
        const data = await res.json();
        path = data.path;
        fileUploaded = true;
      }

      // 2. Формируем объект данных
      const ticketData = { name, description };

      if (fileUploaded) {
        ticketData.path = path;
      }

      // 3. Отправляем тикет в сервис
      if (id) {
        // Запрашиваем текущее состояние тикета, чтобы проверить старый путь к картинке
        this.ticketService.get(id, (currentTicket) => {
          if (shouldDeleteOldImage && !fileUploaded) {
            ticketData.path = ''; // Пользователь удалил картинку и не загрузил новую
          } else if (!fileUploaded && currentTicket.path) {
            ticketData.path = currentTicket.path; // Сохраняем старую картинку
          }

          this.ticketService.update(id, ticketData, () => {
            this.ticketModal.close();
            this.refresh();
            fileInput.value = '';
            shouldDeleteOldImage = false;
          });
        });
      } else {
        ticketData.path = path;
        this.ticketService.create({ ...ticketData, status: false }, () => {
          this.ticketModal.close();
          this.refresh();
          fileInput.value = '';
        });
      }
    });

    // Клик по кнопке «Удалить» картинку внутри модалки
    const currentFileContainer = this.container.querySelector('#current-file-container');
    this.container.querySelector('#delete-current-file-btn').addEventListener('click', () => {
      shouldDeleteOldImage = true;
      currentFileContainer.classList.add('hidden');
      this.container.querySelector('#ticket-file').value = '';
    });

    this.container.querySelector('#confirm-delete-btn').addEventListener('click', () => {
      if (this.ticketToDelete) {
        this.ticketService.delete(this.ticketToDelete, () => {
          this.deleteModal.classList.add('hidden');
          this.ticketToDelete = null;
          this.refresh();
        });
      }
    });

    this.listEl.addEventListener('click', (e) => {
      const ticketEl = e.target.closest('.ticket');
      if (!ticketEl) return;
      const { id } = ticketEl.dataset;

      if (e.target.classList.contains('ticket-status')) {
        const isDone = e.target.classList.contains('done');
        this.ticketService.update(id, { status: !isDone }, () => this.refresh());
        return;
      }

      if (e.target.classList.contains('edit-btn')) {
        this.ticketService.get(id, (fullTicket) => {
          this.ticketModal.open('edit', fullTicket);
          shouldDeleteOldImage = false;

          const modalFileContainer = this.container.querySelector('#current-file-container');
          const modalFileName = this.container.querySelector('#current-file-name');

          // Если у тикета на сервере есть картинка — показываем плашку удаления
          if (fullTicket.path) {
            modalFileName.textContent = `Файл: ${fullTicket.path.split('/').pop()}`;
            modalFileContainer.classList.remove('hidden');
          } else {
            modalFileContainer.classList.add('hidden');
          }
        });
        return;
      }

      if (e.target.classList.contains('delete-btn')) {
        this.ticketToDelete = id;
        this.deleteModal.classList.remove('hidden');
        return;
      }

      const descEl = ticketEl.querySelector('.ticket-description');
      if (!descEl.classList.contains('hidden')) {
        descEl.classList.add('hidden');
      } else {
        this.ticketService.get(id, (fullTicket) => {
          descEl.textContent = fullTicket.description || 'Описание отсутствует';
          descEl.classList.remove('hidden');
        });
      }
    });
  }

  refresh() {
    this.listEl.innerHTML = '';
    this.ticketService.list((tickets) => {
      if (!tickets) return;
      tickets.forEach((ticket) => {
        const html = TicketView.renderTicket(ticket);
        this.listEl.insertAdjacentHTML('beforeend', html);
      });
    });
  }
}
