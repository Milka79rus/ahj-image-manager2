import '../css/style.css';
import HelpDesk from './HelpDesk';
import TicketService from './TicketService';
import ImageManager from './ImageManager';

document.addEventListener('DOMContentLoaded', () => {
  const container = document.querySelector('#app');

  if (!container) {
    return;
  }

  // Инициализация сервисов
  const helpDesk = new HelpDesk(container, new TicketService());
  helpDesk.init();

  const imageManager = new ImageManager();
  imageManager.init();
});
